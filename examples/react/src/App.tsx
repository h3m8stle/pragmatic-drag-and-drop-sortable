import { autoScrollWindowForElements } from "@atlaskit/pragmatic-drag-and-drop-auto-scroll/element";
import { useEffect, useSyncExternalStore } from "react";
import { AgendaExample } from "./agenda/AgendaExample";
import { BoardExample } from "./board/BoardExample";
import { FilesExample } from "./files/FilesExample";
import { FormExample } from "./form/FormExample";
import { OnCallExample } from "./on-call/OnCallExample";
import { PagesExample } from "./pages/PagesExample";
import { PaletteExample } from "./palette/PaletteExample";
import { ReportsExample } from "./reports/ReportsExample";
import { RouteExample } from "./route/RouteExample";
import { FpsCounter } from "./shared/FpsCounter";

const examples = {
  board: { name: "Board", Example: BoardExample },
  agenda: { name: "Agenda", Example: AgendaExample },
  palette: { name: "Palette", Example: PaletteExample },
  route: { name: "Route", Example: RouteExample },
  form: { name: "Form", Example: FormExample },
  "on-call": { name: "On call", Example: OnCallExample },
  pages: { name: "Pages", Example: PagesExample },
  files: { name: "Files", Example: FilesExample },
  reports: { name: "Reports", Example: ReportsExample },
};
type ExampleId = keyof typeof examples;

const readHash = (): ExampleId => {
  const id = location.hash.slice(1);
  return id in examples ? (id as ExampleId) : "board";
};

const subscribe = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
};

export const App = () => {
  const current = useSyncExternalStore(subscribe, readHash);
  const { Example } = examples[current];

  useEffect(() => autoScrollWindowForElements(), []);

  return (
    <div className="app">
      <header className="app-bar">
        <nav className="app-tabs" aria-label="Examples">
          {Object.entries(examples).map(([id, { name }]) => (
            <a
              key={id}
              href={`#${id}`}
              className="app-tab"
              aria-current={id === current ? "page" : undefined}
            >
              {name}
            </a>
          ))}
        </nav>
        <FpsCounter />
      </header>
      <Example />
    </div>
  );
};
