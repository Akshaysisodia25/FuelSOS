import { readFileSync } from "node:fs";
function change(content, anchor, replacement) {
  if (content.split(anchor).length !== 2)
    throw Error("V6 integration changed: " + anchor);
  return content.replace(anchor, replacement);
}
export function hooks(builder) {
  builder.onLoad({ filter: /v4\/Experience\.jsx$/ }, ({ path }) => {
    let src = readFileSync(path, "utf8");
    src = change(src, '<i>\n            <Zap />\n          </i>\n          Fuel<span>SOS</span>', '<Brand/>');
    src = change(src, '<div className="worldbar">', '<Intro show={show}/><div className="worldbar">');
    src = change(
      src,
      '<div className="vAccount">',
      '<div className="vAccount"><Theme/><button type="button" className="headerEmergency" aria-label="Emergency help" onClick={()=>show("emergency")}><LifeBuoy/></button>',
    );
    src = change(
      src,
      '<button className="nearLink"',
      '<Copilot {...{book,show,user,pickup,point,service}}/><button className="nearLink"',
    );
    src = change(
      src,
      "<Garage choose={choose} initial={types.indexOf(chosen)} />",
      '<Garage choose={choose} initial={types.indexOf(chosen)} /><button onClick={()=>{close();window.dispatchEvent(new Event("v6passport"))}}>Vehicle passport & reminders</button>',
    );
    return {
      loader: "jsx",
      contents:
        'import {Brand,Intro} from "../v6/Intro.jsx"; import {Theme} from "../v5/Theme.jsx"; import {Copilot} from "../v6/Copilot.jsx";\n' +
        src,
    };
  });
  builder.onLoad({ filter: /src\/Booking\.jsx$/ }, ({ path }) => {
    let src = readFileSync(path, "utf8");
    src = change(
      src,
      "{o.km} km · {o.eta} min",
      '{o.km} km · {o.eta} min {o.id<0&&crews[-1-o.id]?" · Demo trust "+trust(crews[-1-o.id])+"/100":""}',
    );
    src = change(
      src,
      "<h3>{offer.name}</h3>",
      "<h3>{offer.name}</h3><p>Price protection · Only the confirmed total can be booked. Changes require a fresh quote.</p>",
    );
    return {
      loader: "jsx",
      contents: 'import {crews,trust} from "../lab/v6/logic.js";\n' + src,
    };
  });
}
