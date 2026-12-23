import TopBar from "./TopBar";
import TrailArt from "./TrailArt";
export default function StoryHeader({ title, description, back, art }: { title: string; description: string; back: string; art?: "trails" | "section" }) {
  return <div className="trail-header">
    <TopBar title={title} backHref={back}/>
    <div className="trail-header-body"><div><p>{description}</p></div>
      {art && <TrailArt kind={art} name={art === "section" ? title : ""}/>}</div>
  </div>;
}

