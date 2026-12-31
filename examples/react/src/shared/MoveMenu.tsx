import { getMoveActions, placeMenu, runMoveAction } from "@examples/shared/move-menu";
import { useId, useRef } from "react";

type MoveMenuProps = {
  label: string;
  index: number;
  count: number;
  /** Other lists that the item can be moved to */
  lists?: string[];
};

export const MoveMenu = ({ label, index, count, lists }: MoveMenuProps) => {
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  return (
    <>
      <button
        ref={buttonRef}
        className="move-menu-button"
        type="button"
        popoverTarget={id}
        aria-label={`Move ${label} to`}
        onClick={(event) => event.stopPropagation()}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          {[3, 8, 13].map((x) => (
            <circle key={x} cx={x} cy="8" r="1.5" />
          ))}
        </svg>
      </button>
      <div
        id={id}
        ref={menuRef}
        popover="auto"
        className="move-menu"
        onToggle={() => placeMenu(menuRef.current!, buttonRef.current!)}
      >
        {getMoveActions({ index, count, lists }).map((action) => (
          <button
            key={action.label}
            className="move-menu-action"
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              runMoveAction(menuRef.current!, action);
            }}
          >
            {action.label}
          </button>
        ))}
      </div>
    </>
  );
};
