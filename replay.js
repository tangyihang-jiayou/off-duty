// Local, opt-in replay capture. Only the game's canvas and its own audio bus
// enter the recording. No camera, microphone or display-capture permissions.
(() => {
  'use strict'
  const type = window.MediaRecorder && HTMLCanvasElement.prototype.captureStream &&
    ['video/mp4;codecs=avc1.4d002a,mp4a.40.2','video/mp4', 'video/webm;codecs=vp8,opus','video/webm'].find(s=>MediaRecorder.isTypeSupported(s))
  let active=null, url='', serial=0, phase='idle', cutoff=0, finishTimer=0, mime=''
  function discard(){
    serial++
    stop()
    if(url)URL.revokeObjectURL(url)
    url=''
    phase='idle'
  }
  function stop(){
    clearTimeout(cutoff);clearTimeout(finishTimer)
    if(active && active.state!=='inactive') {
      phase='saving'
      active.stop()
    }
    active=null
  }
  function start(canvas){
    discard()
    if(!type)return
    const id=serial
    let video
    try{
      video=canvas.captureStream(30)
      const track=SFX.stream()?.getAudioTracks()[0]
      if(track)video.addTrack(track)
      const recorder=new MediaRecorder(video,{mimeType:type,videoBitsPerSecond:6000000,audioBitsPerSecond:128000})
      const parts=[]
      recorder.ondataavailable=e=>{if(e.data.size && serial===id)parts.push(e.data)}
      recorder.onerror=()=>{if(serial===id)phase='fail'}
      recorder.onstop=()=>{
        video.getVideoTracks().forEach(track=>track.stop())
        if(serial!==id)return
        if(!parts.length){phase='fail';return}
        mime=recorder.mimeType||type
        url=URL.createObjectURL(new Blob(parts,{type:mime}))
        phase='done'
      }
      recorder.start()
      phase='recording'
      active=recorder
      cutoff=setTimeout(stop,60000)
    }catch{
      video?.getVideoTracks().forEach(track=>track.stop())
      phase='fail'
    }
  }
  function finish(){
    if(active)finishTimer=setTimeout(stop,1200)
  }
  function pause(paused){
    const r=active
    if(!r)return
    if(paused&&r.state==='recording')r.pause()
    else if(!paused&&r.state==='paused')r.resume()
  }
  function download(meters){
    if(!url)return
    const link=document.createElement('a')
    link.href=url
    link.download='不上班-'+meters+'m.'+(mime.startsWith('video/mp4')?'mp4':'webm')
    link.target='_blank'
    document.body.append(link);link.click();link.remove()
  }
  globalThis.Replay={start,discard,pause,finish,download,get state(){return phase},supported:!!type}
})()
