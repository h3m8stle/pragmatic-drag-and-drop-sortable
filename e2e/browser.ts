// Drags for real: `bun run test:browser`. Uses the Chrome that is installed on this machine,
// or Firefox with `BROWSER=firefox`, after `bunx playwright-core install firefox`.
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { chromium, firefox, type Page } from "playwright-core";
import { createServer } from "vite";

type App = "fixture" | "vue" | "react";

const startServer = async (path: string) => {
  const server = await createServer({
    root: fileURLToPath(new URL(path, import.meta.url)),
    logLevel: "error",
    server: { port: 0 },
  });
  await server.listen();
  return { server, url: server.resolvedUrls!.local[0] };
};

const servers = {
  fixture: await startServer("./fixture"),
  vue: await startServer("../examples/vue"),
  react: await startServer("../examples/react"),
};
const browser =
  process.env.BROWSER === "firefox"
    ? await firefox.launch()
    : await chromium.launch({ channel: "chrome" });

type Point = [x: number, y: number];

declare global {
  interface Window {
    moves: number;
    firstItems: number[];
    scrollListeners: number;
    calls: string[];
    removeEvents: () => void;
    moveItem: (from: string, index: number, finishIndex: number, to?: string) => boolean;
    jump: { distance: number; key?: string; from?: number[]; to?: number[] };
  }
}

const setup = async (app: App, path: string) => {
  const context = await browser.newContext({
    viewport: app === "fixture" ? { width: 1300, height: 1700 } : { width: 1000, height: 700 },
  });
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    // Firefox points out that auto scroll could be smoother, for any page that does it
    if (message.text().includes("scroll-linked positioning effect")) return;
    if (["error", "warning"].includes(message.type())) problems.push(message.text());
  });
  await page.goto(servers[app].url + path);
  await page.waitForSelector("[draggable]");
  // `transition: all` also animates the first styles, and with it the size of the items
  await page.waitForTimeout(50);
  await page.waitForFunction(() => document.getAnimations().length === 0);

  const box = async (selector: string) => (await page.locator(selector).boundingBox())!;
  const center = async (selector: string): Promise<Point> => {
    const { x, y, width, height } = await box(selector);
    return [x + width / 2, y + height / 2];
  };
  // Position of every item, by its text. Hidden placeholders are left out.
  const positions = () =>
    page.evaluate(() =>
      Object.fromEntries(
        [...document.querySelectorAll<HTMLElement>("[draggable]")]
          .filter((e) => e.style.opacity !== "0" && !e.closest("[data-sortable-preview]"))
          .map((e) => [
            e.parentElement!.id + e.textContent,
            Object.values(e.getBoundingClientRect().toJSON()).slice(0, 4),
          ]),
      ),
    );
  return {
    page,
    problems,
    box,
    center,
    positions,
    order: (selector: string) =>
      page.$$eval(`${selector} > *`, (all) =>
        all.map((e) => e.querySelector("span")!.textContent).join(" "),
      ),
    grab: async (selector: string) => {
      const [x, y] = await center(selector);
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 3, y + 3);
    },
    // Chrome keeps firing `dragover` while the pointer is held still, but an automated
    // pointer only does so when it is told to move
    hold: async ([x, y]: Point, times = 8) => {
      await page.mouse.move(x, y, { steps: 6 });
      for (let i = 0; i < times; i++) {
        await page.mouse.move(x, y);
        await page.waitForTimeout(40);
      }
    },
    drop: async () => {
      await page.mouse.up();
      await page.waitForTimeout(350);
    },
    /** Drops, and fails if any of the other items, or a container, jumps when the order changes. */
    dropWithoutJump: async (dragged: string | null, containers: string) => {
      await page.evaluate(
        ([draggedText, containerSelector]) => {
          window.jump = { distance: 0 };
          let last: Record<string, number[]> = {};
          const next = () => {
            const now: Record<string, number[]> = {};
            for (const e of document.querySelectorAll(
              `[draggable]:not([data-sortable-preview]), ${containerSelector}`,
            )) {
              // The dragged item itself can be in another list on the next frame
              if (e.textContent!.trim() === draggedText && !e.id) continue;
              const key = e.id || e.parentElement!.id + e.textContent;
              const { x, y, width, height } = e.getBoundingClientRect();
              now[key] = [x, y, width, height];
              last[key]?.forEach((value, i) => {
                const distance = Math.abs(value - now[key][i]);
                if (distance > window.jump.distance)
                  window.jump = { distance, key, from: last[key], to: now[key] };
              });
            }
            last = now;
            requestAnimationFrame(next);
          };
          next();
        },
        [dragged, containers],
      );
      await page.mouse.up();
      await page.waitForTimeout(350);
      const jump = await page.evaluate(() => window.jump);
      assert.ok(jump.distance < 1, `jumped on drop: ${JSON.stringify(jump)}`);
    },
    assertClean: async () => {
      const leftovers = await page.evaluate(() => [
        document.querySelectorAll("[data-sortable-preview], [data-sortable-placeholder]").length,
        [
          ...document.querySelectorAll<HTMLElement>(
            "[draggable], .list, .grid, .row, .board, .board-column-cards",
          ),
        ].filter(
          ({ style }) =>
            style?.translate ||
            style?.transition ||
            style?.height ||
            style?.opacity ||
            style?.order,
        ).length,
      ]);
      assert.deepEqual(leftovers, [0, 0], "styles or attributes were left behind");
    },
  };
};

const item = (list: string, n: number) => `#${list} > :nth-child(${n + 1})`;
const card = (id: string) => `li:has(> article):has-text("${id}")`;
const lane = (n: number) => `.board > :nth-child(${n})`;
const row = (title: string) => `li:has-text("${title}"):not([data-sortable-preview])`;
const cards = (page: Page, n: number) =>
  page.$$eval(`${lane(n)} li`, (all) =>
    all.map((e) => e.textContent!.match(/NB-(\d{3})/)![1]).join(" "),
  );

const fixture = "";
const board = "#board";

const chooseMove = async (page: Page, itemSelector: string, action: string) => {
  await page.click(`${itemSelector} .move-menu-button`);
  await page.click(`.move-menu:popover-open >> text="${action}"`);
  await page.waitForTimeout(400);
};

type Test = [
  name: string,
  path: string,
  run: (t: Awaited<ReturnType<typeof setup>>) => Promise<void>,
];

const tests: Test[] = [
  [
    "callbacks: a new position, the same position, and Escape",
    fixture,
    async (t) => {
      const calls = () => t.page.evaluate(() => window.calls.splice(0));
      await t.grab(item("events", 0));
      await t.hold(await t.center(item("events", 2)));
      await t.drop();
      assert.deepEqual(await calls(), ["sort", "reorder 0 2", "settle 2"]);
      // Far enough to start a drag on every platform, and still the same position
      const [sameX, sameY] = await t.center(item("events", 1));
      await t.grab(item("events", 1));
      await t.hold([sameX + 20, sameY], 3);
      await t.drop();
      assert.deepEqual(await calls(), ["sort", "settle 1"]);
      await t.grab(item("events", 0));
      await t.hold(await t.center(item("events", 2)));
      await t.page.keyboard.press("Escape");
      await t.drop();
      assert.deepEqual(await calls(), ["sort"]);
      await t.assertClean();
    },
  ],
  [
    "moveSortableItem: moves, announces, and refuses what is not possible",
    fixture,
    async (t) => {
      assert.equal(await t.page.evaluate(() => window.moveItem("events", 0, 99)), true);
      await t.page.waitForTimeout(350);
      assert.equal(await t.order("#events"), "1 2 3 0", "it stays within the list");
      await t.page.waitForFunction(() =>
        [...document.querySelectorAll("[role=status], [role=alert], [aria-live]")].some((e) =>
          e.textContent!.includes("custom drop 4/4"),
        ),
      );
      assert.equal(await t.page.evaluate(() => window.moveItem("events", 0, 0, "plain")), false);
      const [activeX, activeY] = await t.center(item("a", 0));
      await t.grab(item("a", 0));
      await t.hold([activeX + 20, activeY], 3);
      assert.equal(await t.page.locator("[data-sortable-preview]").count(), 1);
      assert.equal(await t.page.evaluate(() => window.moveItem("events", 0, 2)), false);
      await t.page.keyboard.press("Escape");
      await t.drop();
      assert.equal(await t.order("#events"), "1 2 3 0");
      await t.assertClean();
    },
  ],
  [
    "a list that is removed during a drag leaves nothing behind",
    fixture,
    async (t) => {
      await t.grab(item("events", 0));
      await t.hold(await t.center(item("events", 2)), 2);
      assert.equal(await t.page.locator("[data-sortable-preview]").count(), 1);
      await t.page.evaluate(() => window.removeEvents());
      await t.page.waitForTimeout(50);
      await t.assertClean();
      await t.drop();
      assert.equal(await t.order("#events"), "0 1 2 3");
      assert.ok(!(await t.page.evaluate(() => window.calls)).some((call) => call !== "sort"));
    },
  ],
  [
    "arguments that are `undefined` don't replace the defaults",
    fixture,
    async (t) => {
      await t.grab(item("a", 0));
      await t.hold(await t.center(item("plain", 1)));
      await t.drop();
      // Its own list is sticky, so it goes to the closest position there
      assert.equal(await t.order("#a"), "a1 a2 a3 a0");
      assert.equal(await t.order("#plain"), "0 1 2");
      await t.page.focus(item("plain", 0));
      await t.page.keyboard.press("Space");
      await t.page.keyboard.press("ArrowDown");
      await t.page.keyboard.press("Space");
      await t.page.waitForTimeout(350);
      assert.equal(await t.order("#plain"), "1 0 2");
      // Sticky, so it can be dropped next to the list
      const { x, y, height } = await t.box("#plain");
      await t.grab(item("plain", 0));
      await t.hold([x + 80, y + height - 10]);
      await t.hold([x + 80, y + height + 60]);
      await t.drop();
      assert.equal(await t.order("#plain"), "0 2 1");
      await t.assertClean();
    },
  ],
  [
    "keyboard: no scroll listeners are left after a drop",
    fixture,
    async (t) => {
      await t.page.evaluate(() => {
        window.scrollListeners = 0;
        const { addEventListener, removeEventListener } = window;
        window.addEventListener = (...args: [string, any, any?]) => {
          if (args[0] === "scroll") window.scrollListeners++;
          addEventListener.apply(window, args);
        };
        window.removeEventListener = (...args: [string, any, any?]) => {
          if (args[0] === "scroll") window.scrollListeners--;
          removeEventListener.apply(window, args);
        };
      });
      await t.page.focus(item("plain", 0));
      for (let i = 0; i < 3; i++) {
        await t.page.keyboard.press("Space");
        assert.equal(await t.page.evaluate(() => window.scrollListeners), 1);
        await t.page.keyboard.press("Space");
        await t.page.waitForTimeout(350);
        assert.equal(await t.page.evaluate(() => window.scrollListeners), 0);
      }
    },
  ],
  [
    "virtual: an item from another list goes to the end of a row",
    fixture,
    async (t) => {
      const { x, y } = await t.box("#shelf-other");
      await t.grab(item("shelf", 0));
      await t.hold([x + 310, y + 20]);
      await t.page.mouse.up();
      // Where the preview ends up
      const left = await t.page.evaluate(() => {
        const layer = document.querySelector("[data-sortable-preview]")!.parentElement!;
        const animation = layer.getAnimations().find((a) => !(a instanceof CSSTransition))!;
        const { translate } = (animation.effect as KeyframeEffect).getKeyframes().at(-1)!;
        return parseFloat(String(translate));
      });
      assert.ok(Math.abs(left - (x + 280)) < 1, `it went to ${left - x}`);
      await t.page.waitForTimeout(350);
      assert.equal(await t.page.getAttribute("#shelf-other", "data-inserted"), "4");
    },
  ],
  [
    "grid: items make room, nothing loops, one change on drop",
    fixture,
    async (t) => {
      await t.page.evaluate(() => {
        window.moves = 0;
        new MutationObserver((r) => (window.moves += r.length)).observe(
          document.querySelector("#grid")!,
          { childList: true },
        );
      });
      const target = await t.center(item("grid", 4));
      await t.grab(item("grid", 0));
      await t.hold(target);
      const before = await t.positions();
      await t.hold(target, 25);
      assert.deepEqual(await t.positions(), before, "items moved while the pointer was held still");
      assert.equal(await t.page.evaluate(() => window.moves), 0, "the DOM changed during the drag");
      await t.dropWithoutJump("0", "#grid");
      assert.equal(await t.order("#grid"), "1 2 3 4 0 5 6 7 8");
      await t.assertClean();
    },
  ],
  [
    "grid: consecutive drags, Escape, drop outside",
    fixture,
    async (t) => {
      await t.grab(item("grid", 8));
      await t.hold(await t.center(item("grid", 0)));
      await t.drop();
      assert.equal(await t.order("#grid"), "8 0 1 2 3 4 5 6 7");
      await t.grab(item("grid", 0));
      await t.hold(await t.center(item("grid", 5)));
      await t.page.keyboard.press("Escape");
      await t.drop();
      assert.equal(await t.order("#grid"), "8 0 1 2 3 4 5 6 7");
      await t.assertClean();
      await t.grab(item("grid", 0));
      await t.hold([950, 185]);
      await t.drop();
      assert.equal(await t.order("#grid"), "0 1 2 3 4 5 6 7 8");
    },
  ],
  [
    "grid: a new drag does not wait for the previous drop to settle",
    fixture,
    async (t) => {
      const [first, last, middle] = [
        await t.center(item("grid", 0)),
        await t.center(item("grid", 8)),
        await t.center(item("grid", 4)),
      ];
      await t.grab(item("grid", 0));
      await t.hold(middle);
      await t.page.mouse.up();
      await t.page.mouse.move(...last);
      await t.page.mouse.down();
      await t.page.mouse.move(last[0] + 3, last[1] + 3);
      await t.hold(first);
      await t.drop();
      assert.equal(await t.order("#grid"), "8 1 2 3 4 0 5 6 7");
      await t.assertClean();
    },
  ],
  [
    "grid: items removed while the drop settles",
    fixture,
    async (t) => {
      const target = await t.center(item("grid", 4));
      await t.grab(item("grid", 0));
      await t.hold(target);
      await t.page.mouse.up();
      await t.page.evaluate(() => document.querySelector("#grid")!.lastElementChild!.remove());
      await t.page.waitForTimeout(350);
      assert.equal(await t.order("#grid"), "0 1 2 3 4 5 6 7");
      await t.assertClean();
    },
  ],
  [
    "reduced motion",
    fixture,
    async (t) => {
      await t.page.emulateMedia({ reducedMotion: "reduce" });
      const target = await t.center(item("grid", 1));
      await t.grab(item("grid", 0));
      await t.hold(target, 2);
      await t.page.mouse.up();
      await t.page.waitForTimeout(60);
      assert.equal(await t.order("#grid"), "1 0 2 3 4 5 6 7 8");
    },
  ],
  [
    "horizontal: handle, locked item, different widths",
    fixture,
    async (t) => {
      const last = await t.box(item("row", 4));
      const end: Point = [last.x + last.width, last.y + 10];
      await t.grab(`${item("row", 0)} span`);
      await t.hold(end, 3);
      await t.drop();
      assert.equal(await t.order("#row"), "0 1 2 3 4", "only the handle drags");
      await t.grab(`${item("row", 4)} b`);
      await t.hold(await t.center(item("row", 0)), 3);
      await t.drop();
      assert.equal(await t.order("#row"), "0 1 2 3 4", "canDrag is respected");
      await t.grab(`${item("row", 0)} b`);
      await t.hold(end);
      await t.dropWithoutJump(":: 0", "#row");
      assert.equal(await t.order("#row"), "1 2 3 4 0");
    },
  ],
  [
    "vertical: the list itself scrolls",
    fixture,
    async (t) => {
      const box = await t.box("#scroll");
      await t.grab(item("scroll", 0));
      await t.hold([box.x + 80, box.y + box.height - 6], 50);
      assert.ok(
        (await t.page.$eval("#scroll", (e) => e.scrollTop)) > 100,
        "it should have scrolled",
      );
      await t.dropWithoutJump("0", "#scroll");
      assert.equal(await t.order("#scroll"), "1 2 3 4 5 6 7 8 0");
      // And back up a little, starting from a scrolled list
      await t.grab(item("scroll", 8));
      await t.hold(await t.center(item("scroll", 7)));
      await t.dropWithoutJump("0", "#scroll");
      assert.equal(await t.order("#scroll"), "1 2 3 4 5 6 7 0 8");
    },
  ],
  [
    "window auto scroll",
    fixture,
    async (t) => {
      await t.page.setViewportSize({ width: 1000, height: 300 });
      await t.grab(item("grid", 0));
      await t.hold([100, 293], 40);
      assert.ok((await t.page.evaluate(() => scrollY)) > 20, "it should have scrolled");
      await t.drop();
      assert.ok(
        (await t.order("#grid")).startsWith("1 2 3 4 5 6 "),
        "it should be on the last row",
      );
    },
  ],
  [
    "two lists: move, both ways",
    fixture,
    async (t) => {
      const target = await t.center(item("b", 1));
      await t.grab(item("a", 1));
      await t.hold(target);
      await t.dropWithoutJump("a1", "#a, #b");
      assert.equal(await t.order("#a"), "a0 a2 a3");
      assert.equal(await t.order("#b"), "b0 a1 b1 b2");
      await t.assertClean();
      const top = await t.center(item("a", 0));
      await t.grab(item("b", 1));
      await t.hold(top);
      await t.dropWithoutJump("a1", "#a, #b");
      assert.equal(await t.order("#a"), "a1 a0 a2 a3");
      assert.equal(await t.order("#b"), "b0 b1 b2");
    },
  ],
  [
    "two lists: into an empty list, and the last item out again",
    fixture,
    async (t) => {
      const empty = await t.center("#empty");
      await t.grab(item("b", 2));
      await t.hold(empty);
      await t.dropWithoutJump("b2", "#b, #empty");
      assert.equal(await t.order("#empty"), "b2");
      const target = await t.center(item("a", 3));
      await t.grab(item("empty", 0));
      await t.hold(target);
      await t.dropWithoutJump("b2", "#a, #empty");
      assert.equal(await t.order("#empty"), "");
      assert.equal(await t.order("#a"), "a0 a1 a2 b2 a3");
      await t.assertClean();
    },
  ],
  [
    "two lists: pass over one list, end in another, or cancel",
    fixture,
    async (t) => {
      const before = await t.positions();
      const [b, empty] = [await t.center(item("b", 0)), await t.center("#empty")];
      await t.grab(item("a", 0));
      await t.hold(b);
      await t.hold(empty);
      await t.page.keyboard.press("Escape");
      await t.drop();
      assert.deepEqual(await t.positions(), before, "everything should be back in place");
      await t.assertClean();
      await t.grab(item("a", 0));
      await t.hold(b);
      await t.hold(empty);
      await t.dropWithoutJump("a0", "#a, #b, #empty");
      assert.equal(await t.order("#b"), "b0 b1 b2");
      assert.equal(await t.order("#empty"), "a0");
    },
  ],
  [
    "two lists: other lists and drop targets",
    fixture,
    async (t) => {
      const scroll = await t.center("#scroll");
      await t.grab(item("a", 0));
      await t.hold(scroll);
      await t.drop();
      assert.equal(
        await t.page.locator("#scroll > *").count(),
        9,
        "#scroll only accepts its own items",
      );
      const before = await t.order("#a");
      const trash = await t.center("#trash");
      await t.grab(item("a", 0));
      await t.hold(trash);
      const [x, y] = await t.center("[data-sortable-preview]");
      assert.ok(Math.hypot(x - trash[0], y - trash[1]) < 10, "the preview follows the pointer");
      await t.drop();
      assert.equal(await t.page.textContent("#trash"), "Dropped");
      assert.equal(await t.order("#a"), before);
      await t.assertClean();
    },
  ],
  [
    "flow: wrapping tags",
    fixture,
    async (t) => {
      const target = await t.center(item("tags", 6));
      await t.grab(item("tags", 1));
      await t.hold(target);
      await t.dropWithoutJump("1", "#tags");
      assert.equal(await t.order("#tags"), "0 2 3 4 5 6 1 7 8");
      await t.assertClean();
    },
  ],
  [
    "flow: one item on every row, until they are in another order",
    fixture,
    async (t) => {
      const first = await t.box(item("wrap", 0));
      const second = await t.box(item("wrap", 1));
      await t.grab(item("wrap", 0));
      // Next to the last item, that is where it fits when the wide one is first
      await t.hold([first.x + 66, second.y + 15]);
      const placeholder = await t.box("#wrap [data-sortable-placeholder]");
      assert.deepEqual([placeholder.x, placeholder.y], [first.x + 46, second.y]);
      // The container has one row less in this order, so only the items are compared
      await t.dropWithoutJump("0", "#wrap .item");
      assert.equal(await t.order("#wrap"), "1 2 0");
      await t.assertClean();
    },
  ],
  [
    "flow: grid with items that span several cells",
    fixture,
    async (t) => {
      const target = await t.center(item("spans", 6));
      await t.grab(item("spans", 0));
      await t.hold(target);
      await t.dropWithoutJump("0", "#spans");
      assert.notEqual(await t.order("#spans"), "0 1 2 3 4 5 6");
      const first = await t.center(item("spans", 0));
      await t.page.mouse.move(...(await t.center(item("spans", 3))));
      await t.grab(item("spans", 3));
      await t.hold(first);
      const dragged = await t.page.textContent("#spans [data-sortable-placeholder]");
      await t.dropWithoutJump(dragged, "#spans");
      await t.assertClean();
    },
  ],
  [
    "pinned items stay in place",
    fixture,
    async (t) => {
      const first = await t.center(item("pinned", 0));
      const last = await t.center(item("pinned", 4));
      await t.grab(item("pinned", 2));
      await t.hold([first[0] - 30, first[1]]);
      await t.drop();
      assert.equal(await t.order("#pinned"), "0 2 1 3 4");
      await t.grab(item("pinned", 1));
      await t.hold([last[0] + 60, last[1]]);
      await t.dropWithoutJump("2", "#pinned");
      assert.equal(await t.order("#pinned"), "0 1 3 2 4");
    },
  ],
  [
    "pinned items stay in place when an item of another list is added",
    fixture,
    async (t) => {
      const team = await t.box("#team");
      await t.grab(item("guests", 0));
      await t.hold([team.x + 20, team.y + 2]);
      await t.dropWithoutJump("guests0", "#team");
      assert.equal(await t.order("#team"), "team0 guests0 team1 team2");
      const now = await t.box("#team");
      await t.grab(item("guests", 0));
      await t.hold([now.x + 20, now.y + now.height - 2]);
      await t.dropWithoutJump("guests1", "#team");
      assert.equal(await t.order("#team"), "team0 guests0 team1 guests1 team2");
      assert.equal(await t.page.evaluate(() => window.moveItem("guests", 0, 0, "team")), true);
      await t.page.waitForTimeout(350);
      assert.equal(await t.order("#team"), "team0 guests2 guests0 team1 guests1 team2");
      assert.equal(await t.order("#guests"), "");
      await t.assertClean();
    },
  ],
  [
    "copy: the original stays, and can be copied again",
    fixture,
    async (t) => {
      const target = await t.center(item("form", 1));
      for (const n of [0, 1]) {
        await t.grab(item("tools", n));
        await t.hold(target);
        assert.equal(
          await t.page.$eval(item("tools", n), (e) => (e as HTMLElement).style.opacity),
          "",
        );
        await t.drop();
      }
      assert.equal(await t.order("#tools"), "tools0 tools1");
      assert.equal(await t.order("#form"), "form0 copy (copy) copy (copy) form1 form2");
      await t.assertClean();
    },
  ],
  [
    "several items come together, and land as a group",
    fixture,
    async (t) => {
      const target = await t.center(item("multi", 5));
      await t.grab(item("multi", 1));
      await t.hold(target);
      assert.equal(await t.page.locator("[data-sortable-preview]").count(), 2);
      await t.dropWithoutJump("", "#multi");
      assert.equal(await t.order("#multi"), "0 2 3 5 1 4");
      await t.assertClean();
    },
  ],
  [
    "several items: Escape puts them back",
    fixture,
    async (t) => {
      const before = await t.positions();
      const target = await t.center(item("multi", 3));
      await t.grab(item("multi", 1));
      await t.hold(target);
      await t.page.keyboard.press("Escape");
      await t.drop();
      assert.deepEqual(await t.positions(), before);
      await t.assertClean();
    },
  ],
  [
    "several items can be stacked, and still land in their own places",
    fixture,
    async (t) => {
      await t.page.evaluate(() => {
        document.querySelector<HTMLElement>("#multi")!.dataset.isStacked = "true";
      });
      const target = await t.center(item("multi", 5));
      await t.grab(item("multi", 4));
      await t.hold(target);
      const [other, dragged] = await t.page.$$eval("[data-sortable-preview]", (all) =>
        all.map((e) => e.getBoundingClientRect().toJSON() as DOMRect),
      );
      // Behind the dragged one, also when it is higher
      assert.ok(other.height > dragged.height);
      assert.deepEqual([other.right - dragged.right, other.bottom - dragged.bottom], [5, 5]);
      assert.equal(await t.page.textContent("[data-sortable-count]"), "2");
      await t.dropWithoutJump("", "#multi");
      assert.equal(await t.order("#multi"), "0 2 3 5 1 4");
      assert.equal(await t.page.locator("[data-sortable-count]").count(), 0);
      await t.assertClean();
    },
  ],
  [
    "table rows keep their column widths",
    fixture,
    async (t) => {
      const widths = (selector: string) =>
        t.page.$$eval(`${selector} td`, (all) =>
          all.map((e) => Math.round(e.getBoundingClientRect().width)),
        );
      const before = await widths(item("rows", 0));
      const target = await t.center(item("rows", 2));
      await t.grab(item("rows", 0));
      await t.hold(target);
      assert.deepEqual(await widths("[data-sortable-preview]"), before);
      await t.dropWithoutJump("0wide end", "#rows");
      assert.equal(await t.order("#rows"), "1 2 0 3");
    },
  ],
  [
    "virtual list: scroll through thousands of items",
    fixture,
    async (t) => {
      const box = await t.box("#viewport");
      await t.grab('#virtual [data-index="1"]');
      await t.hold([box.x + 60, box.y + box.height - 5], 60);
      assert.ok(
        (await t.page.$eval("#viewport", (e) => e.scrollTop)) > 400,
        "it should have scrolled",
      );
      await t.hold([box.x + 60, box.y + 120], 6);
      const [, y] = await t.center("[data-sortable-preview]");
      await t.drop();
      const landed = await t.page.evaluate(
        () =>
          [...document.querySelectorAll("#virtual .item")]
            .find((e) => e.textContent === "1")!
            .getBoundingClientRect().y + 17,
      );
      assert.ok(Math.abs(landed - y) <= 17, "it should land where it was dropped");
      const order = await t.page.evaluate(() => window.firstItems);
      const index = order.indexOf(1);
      assert.ok(
        index > 10 &&
          order[0] === 0 &&
          order[1] === 2 &&
          order[index - 1] === index &&
          order[index + 1] === index + 1,
      );
      await t.assertClean();
    },
  ],
  [
    "keyboard: move, drop, cancel, and keep focus",
    fixture,
    async (t) => {
      const press = async (...keys: string[]) => {
        for (const key of keys) await t.page.keyboard.press(key);
      };
      const focused = () => t.page.evaluate(() => document.activeElement!.textContent);
      const spoken = async () => {
        await t.page.waitForTimeout(1100);
        return t.page.evaluate(() =>
          [...document.querySelectorAll("[role=status], [role=alert], [aria-live]")]
            .map((e) => e.textContent)
            .join(),
        );
      };
      await t.page.focus(item("grid", 0));
      await press("Space", "ArrowRight", "ArrowDown");
      assert.match(await spoken(), /Position 5 of 9/);
      await press("Space");
      await t.page.waitForTimeout(350);
      assert.equal(await t.order("#grid"), "1 2 3 4 0 5 6 7 8");
      assert.equal(await focused(), "0");
      assert.match(await spoken(), /Moved 0 from position 1 to position 5 of 9\./);
      await press("Enter", "ArrowUp", "Escape");
      await t.page.waitForTimeout(350);
      assert.equal(await t.order("#grid"), "1 2 3 4 0 5 6 7 8");
      assert.equal(await focused(), "0");
      await t.assertClean();
      await press("Space", "ArrowLeft");
      await t.page.mouse.click(5, 5);
      await t.page.waitForTimeout(100);
      await t.assertClean();
      assert.equal(await t.order("#grid"), "1 2 3 4 0 5 6 7 8");
    },
  ],
  [
    "keyboard: Tab doesn't leave an item that is picked up",
    fixture,
    async (t) => {
      const focused = () => t.page.evaluate(() => document.activeElement!.textContent);
      await t.page.focus(item("events", 0));
      for (const key of ["Space", "ArrowDown", "Tab"]) await t.page.keyboard.press(key);
      assert.equal(await focused(), "0");
      assert.equal(await t.page.locator("[data-sortable-preview]").count(), 1);
      await t.page.keyboard.press("Space");
      await t.page.waitForTimeout(350);
      assert.equal(await t.order("#events"), "1 0 2 3");
      await t.page.keyboard.press("Tab");
      assert.equal(await focused(), "2");
      await t.assertClean();
    },
  ],
  [
    "keyboard: several items move together, and the focused one keeps focus",
    fixture,
    async (t) => {
      // Not the first one of the items that move
      await t.page.focus(item("multi", 4));
      await t.page.keyboard.press("Space");
      assert.equal(await t.page.locator("[data-sortable-preview]").count(), 2);
      for (const key of ["ArrowUp", "Space"]) await t.page.keyboard.press(key);
      await t.page.waitForTimeout(350);
      assert.equal(await t.order("#multi"), "0 2 1 4 3 5");
      assert.equal(await t.page.evaluate(() => document.activeElement!.textContent), "4");
      await t.assertClean();
    },
  ],
  [
    "keyboard: to another list, and scroll along",
    fixture,
    async (t) => {
      await t.page.focus(item("a", 1));
      await t.page.keyboard.press("Space");
      await t.page.keyboard.press("ArrowRight");
      await t.page.waitForTimeout(250);
      await t.page.keyboard.press("Space");
      await t.page.waitForTimeout(350);
      assert.equal(await t.order("#a"), "a0 a2 a3");
      assert.match(await t.order("#b"), /a1/);
      assert.equal(await t.page.evaluate(() => document.activeElement!.textContent), "a1");
      await t.page.focus(item("scroll", 0));
      await t.page.keyboard.press("Space");
      for (let i = 0; i < 8; i++) await t.page.keyboard.press("ArrowDown");
      await t.page.waitForTimeout(250);
      const [preview, list] = [await t.box("[data-sortable-preview]"), await t.box("#scroll")];
      assert.ok(
        preview.y >= list.y && preview.y + preview.height <= list.y + list.height,
        "the item should be visible",
      );
      await t.page.keyboard.press("Space");
      await t.page.waitForTimeout(350);
      assert.equal(await t.order("#scroll"), "1 2 3 4 5 6 7 8 0");
      await t.assertClean();
    },
  ],
  [
    "registering again during a drag doesn't end it",
    fixture,
    async (t) => {
      const target = await t.center(item("again", 2));
      await t.grab(item("again", 0));
      await t.hold(target);
      await t.dropWithoutJump("0", "#again");
      assert.equal(await t.order("#again"), "1 2 0 3");
      assert.equal(await t.page.getAttribute("#again", "data-is-latest"), "true");
      await t.assertClean();
      await t.page.focus(item("again", 2));
      for (const key of ["Space", "ArrowUp", "ArrowUp", "Space"]) await t.page.keyboard.press(key);
      await t.page.waitForTimeout(350);
      assert.equal(await t.order("#again"), "0 1 2 3");
      assert.equal(await t.page.evaluate(() => document.activeElement!.textContent), "0");
    },
  ],
  [
    "previews are on top of a modal dialog",
    fixture,
    async (t) => {
      await t.page.click("#open");
      const target = await t.center(item("modal", 2));
      await t.grab(item("modal", 0));
      await t.hold(target);
      // What is visible is what counts, the page behind a dialog is inert for scripts
      const [x, y] = target;
      const image = await t.page.screenshot({ clip: { x: x + 20, y, width: 1, height: 1 } });
      const color = await t.page.evaluate(async (data) => {
        const picture = new Image();
        picture.src = `data:image/png;base64,${data}`;
        await picture.decode();
        const context = document.createElement("canvas").getContext("2d")!;
        context.drawImage(picture, 0, 0);
        return Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3)).join();
      }, image.toString("base64"));
      await t.drop();
      assert.equal(color, "31,132,90", "the preview is behind the dialog");
      assert.equal(await t.order("#modal"), "1 2 0 3");
    },
  ],
  [
    "not sticky: dropping outside cancels, and coming back does not",
    fixture,
    async (t) => {
      const { x, y, height } = await t.box("#strict");
      const outside: Point = [x + 35, y + height + 80];
      await t.grab(item("strict", 0));
      await t.hold(await t.center(item("strict", 4)));
      await t.hold(outside);
      await t.drop();
      assert.equal(await t.order("#strict"), "0 1 2 3 4 5");
      await t.assertClean();
      const target = await t.center(item("strict", 4));
      await t.grab(item("strict", 0));
      await t.hold(outside);
      await t.hold(target);
      await t.drop();
      assert.equal(await t.order("#strict"), "1 2 3 4 0 5");
      await t.assertClean();
    },
  ],
  [
    "the preview of the browser is hidden",
    fixture,
    async (t) => {
      await t.page.evaluate(() => {
        const { setDragImage } = DataTransfer.prototype;
        DataTransfer.prototype.setDragImage = function (image, x, y) {
          const { naturalWidth, naturalHeight } = image as HTMLImageElement;
          window.calls.push(`${image.tagName} ${naturalWidth}x${naturalHeight}`);
          setDragImage.call(this, image, x, y);
        };
      });
      await t.grab(item("grid", 0));
      await t.hold(await t.center(item("grid", 1)), 2);
      assert.deepEqual(await t.page.evaluate(() => window.calls), ["IMG 1x1"]);
      assert.equal(await t.page.locator("[data-sortable-preview]").count(), 1);
      await t.drop();
    },
  ],
  [
    "keyboard: shortcuts with a modifier are left alone",
    fixture,
    async (t) => {
      const { keyboard } = t.page;
      const previews = t.page.locator("[data-sortable-preview]");
      const modifiers = ["Control", "Meta", "Alt"];
      await t.page.focus(item("events", 0));
      for (const modifier of modifiers) {
        await keyboard.press(`${modifier}+Enter`);
        assert.equal(await previews.count(), 0, `${modifier}+Enter picked it up`);
      }
      await keyboard.press("Enter");
      assert.equal(await previews.count(), 1);
      for (const modifier of modifiers) await keyboard.press(`${modifier}+ArrowDown`);
      await keyboard.press("Enter");
      await previews.waitFor({ state: "detached" });
      assert.equal(await t.order("#events"), "0 1 2 3");
      await t.assertClean();
    },
  ],
  [
    "warns when `sortableForElements()` is missing",
    fixture,
    async (t) => {
      await t.page.focus(item("unsorted", 0));
      await t.page.keyboard.press("Enter");
      assert.match(t.problems.splice(0).join(), /needs a `sortableForElements\(\)`/);
      assert.equal(await t.page.evaluate(() => window.moveItem("unsorted", 0, 0)), false);
      assert.match(t.problems.splice(0).join(), /an item and a destination that are sortable/);
      assert.equal(await t.page.evaluate(() => window.moveItem("events", 0, 0, "unsorted")), false);
      assert.match(t.problems.splice(0).join(), /an item and a destination that are sortable/);
      assert.equal(await t.order("#events"), "0 1 2 3");
      await t.assertClean();
    },
  ],
  [
    "warns about items that are not direct children",
    fixture,
    async (t) => {
      await t.grab("#nested");
      await t.hold([20, 20], 2);
      await t.drop();
      assert.match(t.problems.splice(0).join(), /direct child/);
    },
  ],
  [
    "board: move a card to another column",
    board,
    async (t) => {
      const target = await t.center(card("NB-144"));
      await t.grab(card("NB-147"));
      await t.hold(target);
      assert.equal(
        await t.page.$eval("[data-sortable-preview]", (e) => getComputedStyle(e).listStyleType),
        "none",
      );
      await t.drop();
      assert.equal(await cards(t.page, 1), "142 131 150 138 153 155");
      assert.equal(await cards(t.page, 2), "128 147 144 136");
      assert.equal(await t.page.textContent(`${lane(2)} .board-column-count`), "4");
      // The card is a new component now, it has to be draggable again
      const first = await t.center(card("NB-128"));
      await t.grab(card("NB-147"));
      await t.hold(first);
      await t.drop();
      assert.equal(await cards(t.page, 2), "147 128 144 136");
    },
  ],
  [
    "board: long columns scroll, also in the preview",
    board,
    async (t) => {
      const list = `${lane(1)} ul`;
      const { bottom, isScrollable } = await t.page.$eval(list, (e) => ({
        bottom: e.getBoundingClientRect().bottom,
        isScrollable: e.scrollHeight > e.clientHeight,
      }));
      assert.ok(isScrollable && bottom <= 700, "the column should fit in the window");
      await t.page.$eval(list, (e) => (e.scrollTop = 60));
      const target = await t.center(`${lane(2)} [data-handle]`);
      await t.grab(`${lane(1)} [data-handle]`);
      await t.hold(target);
      assert.equal(await t.page.$eval("[data-sortable-preview] ul", (e) => e.scrollTop), 60);
      await t.drop();
      assert.equal(
        await t.page.$$eval(".board h2", (all) => all.map((e) => e.textContent).join()),
        "In progress,To do,In review,Blocked,Done",
      );
      assert.equal(await cards(t.page, 2), "142 147 131 150 138 153 155");
    },
  ],
  [
    "board: move a selection, and respect the limit of a column",
    board,
    async (t) => {
      await t.page.click(card("NB-142"), { modifiers: ["ControlOrMeta"] });
      await t.page.click(card("NB-131"), { modifiers: ["ControlOrMeta"] });
      const target = await t.center(card("NB-144"));
      await t.grab(card("NB-131"));
      await t.hold(target);
      await t.drop();
      assert.equal(await cards(t.page, 1), "147 150 138 153 155");
      assert.deepEqual((await cards(t.page, 2)).split(" ").sort(), [
        "128",
        "131",
        "136",
        "142",
        "144",
      ]);
      // One card fits in the column, and then it is full
      const review = await t.center(card("NB-125"));
      for (const id of ["NB-147", "NB-150"]) {
        await t.page.click("h1");
        await t.grab(card(id));
        await t.hold(review);
        await t.drop();
      }
      assert.equal((await cards(t.page, 3)).split(" ").length, 3);
      assert.doesNotMatch(await cards(t.page, 3), /150/);
    },
  ],
  [
    "board: move with the menu, within a column and to another one",
    board,
    async (t) => {
      const focused = () =>
        t.page.evaluate(() => document.activeElement!.closest("li")?.textContent ?? "");
      await chooseMove(t.page, card("NB-131"), "Move to top");
      assert.equal(await cards(t.page, 1), "131 142 147 150 138 153 155");
      assert.match(await focused(), /NB-131/);
      await chooseMove(t.page, card("NB-131"), "Move down");
      assert.equal(await cards(t.page, 1), "142 131 147 150 138 153 155");
      await chooseMove(t.page, card("NB-131"), "Move to Blocked");
      assert.equal(await cards(t.page, 4), "131");
      assert.match(await focused(), /NB-131/, "the focus moves along to the other column");
      await t.page.waitForTimeout(1100);
      assert.match(
        (await t.page.textContent("[role=status]"))!,
        /^Moved Let people .* from position 2 in To do to position 1 of 1 in Blocked\.$/,
      );
      // A full column is not offered
      await chooseMove(t.page, card("NB-142"), "Move to In review");
      await t.page.click(`${card("NB-147")} .move-menu-button`);
      const full = t.page.locator('.move-menu:popover-open >> text="Move to In review"');
      assert.equal(await full.count(), 0);
    },
  ],
  [
    "board: stacking can be turned off",
    board,
    async (t) => {
      for (const count of [1, 0]) {
        if (!count) await t.page.click("text=Stack cards while dragging");
        for (const id of ["NB-142", "NB-131"]) {
          await t.page.click(card(id), { modifiers: ["ControlOrMeta"] });
        }
        const target = await t.center(card("NB-128"));
        await t.grab(card("NB-142"));
        await t.hold(target, 4);
        assert.equal(await t.page.locator("[data-sortable-preview]").count(), 2);
        assert.equal(await t.page.locator("[data-sortable-count]").count(), count);
        await t.page.keyboard.press("Escape");
        await t.drop();
        await t.page.click(card("NB-147"));
      }
    },
  ],
  [
    "agenda: move with the menu",
    "#agenda",
    async (t) => {
      await chooseMove(t.page, 'li[aria-label^="Hiring"]', "Move to top");
      assert.match((await t.page.textContent("main li"))!, /10:00\s*Hiring/);
    },
  ],
  [
    "reports: move to the bottom of 10,000",
    "#reports",
    async (t) => {
      await chooseMove(t.page, '[data-index="2"]', "Move to bottom");
      const focused = await t.page.evaluate(() =>
        document.activeElement!.closest("li")?.getAttribute("data-index"),
      );
      assert.equal(focused, "9999");
    },
  ],
  [
    "board: with the keyboard",
    board,
    async (t) => {
      await t.page.focus(card("NB-128"));
      for (const key of ["Space", "ArrowDown", "ArrowRight", "ArrowRight"]) {
        await t.page.keyboard.press(key);
        await t.page.waitForTimeout(220);
      }
      await t.page.keyboard.press("Space");
      await t.page.waitForTimeout(350);
      assert.equal(await cards(t.page, 4), "128");
      assert.match(await t.page.evaluate(() => document.activeElement!.textContent!), /NB-128/);
      await t.page.focus(`${lane(4)} [data-handle]`);
      for (const key of ["Space", "ArrowLeft", "Space"]) await t.page.keyboard.press(key);
      await t.page.waitForTimeout(350);
      assert.equal(await t.page.textContent(`${lane(3)} h2`), "Blocked");
    },
  ],
  [
    "pages: subpages move along, and the depth changes",
    "#pages",
    async (t) => {
      const read = () =>
        t.page.$$eval("main li", (all) =>
          all.map(
            (e) => `${(e as HTMLElement).style.getPropertyValue("--depth")} ${e.textContent}`,
          ),
        );
      const start = await t.center(row("Before you leave"));
      // Three pages move, so the ones in between are three rows higher by then
      const target = await t.center(row("Breaks"));
      await t.grab(row("Before you leave"));
      await t.hold([start[0] + 28, target[1]]);
      const indents = await t.page.$$eval("[data-sortable-preview]", (all) =>
        all.map((e) => getComputedStyle(e).paddingLeft),
      );
      assert.deepEqual(indents, ["52px", "78px", "78px"], "the previews show the new depth");
      await t.drop();
      const pages = await read();
      const index = pages.indexOf("2 Before you leave");
      assert.deepEqual(pages.slice(index, index + 3), [
        "2 Before you leave",
        "3 Checking the lights",
        "3 Checking the doors",
      ]);
      assert.equal(pages[index - 1], "1 Tickets and fares");
      // Only to the side
      const [x, y] = await t.center(row("Phone numbers"));
      await t.grab(row("Phone numbers"));
      await t.hold([x + 28, y]);
      await t.drop();
      assert.equal((await read()).at(-1), "1 Phone numbers");
    },
  ],
  [
    "files: only folders can contain something",
    "#files",
    async (t) => {
      const read = () =>
        t.page.$$eval("main li", (all) =>
          all.map(
            (e) =>
              `${(e as HTMLElement).style.getPropertyValue("--depth")} ${e.textContent!.trim()}`,
          ),
        );
      const initial = await read();
      // To the side, below an empty folder
      const [x, y] = await t.center(row("Contacts"));
      await t.grab(row("Contacts"));
      await t.hold([x + 28, y]);
      await t.drop();
      assert.deepEqual(await read(), [...initial.slice(0, -1), "1 Contacts.txt"]);
      // Below a file it can't go any deeper than that file
      const [mapX, mapY] = await t.center(row("Network map"));
      await t.grab(row("Network map"));
      await t.hold([mapX + 200, mapY]);
      await t.drop();
      assert.equal((await read())[6], "2 Network map.png");
      // A folder takes everything in it along, into another folder
      const start = await t.center(row("Holidays"));
      const target = await t.center(row("Photos"));
      await t.grab(row("Holidays"));
      // Four rows move, so the ones in between are four rows higher by then
      await t.hold([
        start[0],
        target[1] - 3 * (target[1] - (await t.center(row("Network map")))[1]),
      ]);
      await t.drop();
      assert.deepEqual(await read(), [
        "0 Timetables",
        "1 Weekdays.pdf",
        "1 Weekend.pdf",
        "0 Photos",
        "1 Holidays",
        "2 New Year.pdf",
        "2 Summer.pdf",
        "2 Network map.png",
        "1 Depot.jpg",
        "1 New bus.jpg",
        "0 Archive",
        "1 Contacts.txt",
      ]);
      await t.assertClean();
    },
  ],
  [
    "form: copy a field type",
    "#form",
    async (t) => {
      const target = await t.center('.form-field:has-text("When was it")');
      await t.grab('.form-kind:has-text("Choice")');
      await t.hold(target);
      await t.drop();
      assert.equal(await t.page.locator(".form-kind").count(), 4);
      assert.deepEqual(
        await t.page.$$eval(".form-field .form-label", (all) => all.map((e) => e.textContent)),
        ["What did you lose?", "New choice field", "When was it?", "Where can we reach you?"],
      );
    },
  ],
  [
    "reports: move one of 10,000",
    "#reports",
    async (t) => {
      const view = await t.box(".reports-viewport");
      await t.grab('[data-index="1"] [data-handle]');
      await t.hold([view.x + 20, view.y + view.height - 6], 40);
      await t.hold([view.x + 20, view.y + 200], 6);
      await t.drop();
      const index = await t.page.$$eval(".reports-report", (all) =>
        Number(all.find((e) => e.textContent!.includes("23999"))!.getAttribute("data-index")),
      );
      assert.ok(index > 10, `it moved to ${index}`);
      assert.ok((await t.page.locator(".reports-report").count()) < 40);
    },
  ],
  [
    "agenda: the times follow the order",
    "#agenda",
    async (t) => {
      const target = await t.center('li:has-text("Numbers") [data-handle]');
      await t.grab('li:has-text("What we heard") [data-handle]');
      await t.hold([target[0], target[1] - 10]);
      await t.drop();
      assert.deepEqual(await t.page.$$eval("li time", (all) => all.map((e) => e.textContent)), [
        "10:00",
        "10:20",
        "10:25",
        "10:40",
        "10:50",
      ]);
    },
  ],
];

let failed = 0;
const run = async (app: App, [name, path, test]: Test) => {
  const t = await setup(app, path);
  try {
    await test(t);
    assert.deepEqual(t.problems, []);
    console.log(`✓ ${app}: ${name}`);
  } catch (error) {
    failed++;
    console.log(
      `✗ ${app}: ${name}\n  ${(error as Error).message.slice(0, 600).replaceAll("\n", "\n  ")}`,
    );
  } finally {
    await t.page.context().close();
  }
};

// The examples have to work the same with every framework
const queue = tests.flatMap((test): [App, Test][] =>
  test[1] === fixture
    ? [["fixture", test]]
    : [
        ["vue", test],
        ["react", test],
      ],
);

// Every test has its own page, so a few can run at the same time
await Promise.all(
  Array.from({ length: 5 }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) await run(...next);
  }),
);

await browser.close();
await Promise.all(Object.values(servers).map(({ server }) => server.close()));
console.log(failed ? `${failed} failed` : "All passed");
process.exit(failed ? 1 : 0);
