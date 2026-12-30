import {useEffect,useRef,useState} from 'react';
import './intro.css';
import bytes from './FuelSOS_logo_reveal.mp4';

let opened=false;
export function Intro({show}) {
  const [visible,setVisible]=useState(()=>!opened&&!matchMedia('(prefers-reduced-motion: reduce)').matches);
  const modal=useRef(null);
  useEffect(()=>{
    opened=true;
    if(!visible)return;
    const el=modal.current;
    el.showModal();
    const done=()=>setVisible(false);
    const video=el.querySelector('video');
    const url=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}));
    video.src=url;
    video.muted=true;
    video.play().catch(()=>{if(el.open) done()});
    const timeout=setTimeout(done,6500);
    return ()=>{clearTimeout(timeout);el.close();URL.revokeObjectURL(url)};
  },[visible]);
  if(!visible)return null;
  return <dialog ref={modal} className="fuelOpening" aria-label="FuelSOS introduction" onCancel={()=>setVisible(false)}>
    <video aria-label="FuelSOS" muted playsInline autoPlay disablePictureInPicture onEnded={()=>setVisible(false)} onError={()=>setVisible(false)}/>
    <div>
      <button type="button" onClick={()=>{setVisible(false);show('emergency')}}>Emergency help</button>
      <button type="button" onClick={()=>setVisible(false)}>Skip intro  ›</button>
    </div>
  </dialog>
}
