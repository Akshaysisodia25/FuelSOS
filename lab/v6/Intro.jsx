import {useEffect,useRef,useState} from 'react';
import './intro.css';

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
    el.querySelector('video').play().catch(done);
    const timeout=setTimeout(done,6500);
    return ()=>{clearTimeout(timeout);el.close()};
  },[visible]);
  if(!visible)return null;
  return <dialog ref={modal} className="fuelOpening" aria-label="FuelSOS introduction" onCancel={()=>setVisible(false)}>
    <video src="/v6-intro.mp4" aria-label="FuelSOS" muted playsInline autoPlay disablePictureInPicture onEnded={()=>setVisible(false)} onError={()=>setVisible(false)}/>
    <div>
      <button type="button" onClick={()=>{setVisible(false);show('emergency')}}>Emergency help</button>
      <button type="button" onClick={()=>setVisible(false)}>Skip intro  ›</button>
    </div>
  </dialog>
}
