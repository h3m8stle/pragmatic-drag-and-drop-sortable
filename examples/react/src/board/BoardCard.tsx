import { labels, type CardData } from "@examples/shared/data/board";
import { MoveMenu } from "../shared/MoveMenu";
import { PersonAvatar } from "../shared/PersonAvatar";

type BoardCardProps = { card: CardData; index: number; count: number; lists: string[] };

export const BoardCard = ({ card, index, count, lists }: BoardCardProps) => {
  const { id, title, label, due, person } = card;
  return (
    <article className="board-card-content">
      <div className="board-card-top">
        <h3 className="board-card-title">{title}</h3>
        <MoveMenu label={title} index={index} count={count} lists={lists} />
      </div>
      <div className="board-card-meta">
        <span className="board-card-label" style={{ color: labels[label].color }}>
          {labels[label].name}
        </span>
        <span>{id}</span>
        {due && <span>{due}</span>}
        <PersonAvatar className="board-card-person" person={person} />
      </div>
    </article>
  );
};
