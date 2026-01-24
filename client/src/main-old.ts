import { Application, Assets, Container, Sprite, Texture } from "pixi.js";
import { Client } from "colyseus.js";

interface Cell {
  x: number;
  y: number;
  types: string[];
  tile_ids: string[];
}

interface ViewMap {
  width: number;
  height: number;
  cells: Cell[];
}

const TILE_SIZE = 32;

(async () => {
  // Create PixiJS application
  const app = new Application();
  await app.init({ background: "#1099bb", resizeTo: window });
  document.getElementById("pixi-container")!.appendChild(app.canvas);

  // Load texture pack metadata and image
  const texturePackData = await fetch("/assets/pixi.pack.json").then(r => r.json());
  const baseTexture = await Assets.load("/assets/pixi.pack.png");

  // Create container for tiles
  const tileContainer = new Container();
  app.stage.addChild(tileContainer);

  // Render function
  function renderViewMap(viewMap: ViewMap) {
    tileContainer.removeChildren();

    for (const tile of viewMap.cells) {
      if (!tile.tile_ids || tile.tile_ids.length === 0) continue;

      const tileId = tile.tile_ids[0];
      const frameData = texturePackData.frames?.[tileId];

      if (!frameData) continue;

      // Create sprite with frame from texture pack
      const sprite = new Sprite({
        texture: new Texture({
          source: baseTexture.source,
          frame: {
            x: frameData.frame.x,
            y: frameData.frame.y,
            width: frameData.frame.w,
            height: frameData.frame.h,
          },
        }),
      });

      sprite.x = tile.x * TILE_SIZE;
      sprite.y = tile.y * TILE_SIZE;
      sprite.width = TILE_SIZE;
      sprite.height = TILE_SIZE;

      tileContainer.addChild(sprite);
    }
  }

  // Connect to Colyseus server
  const client = new Client("ws://localhost:2567");
  const room = await client.joinOrCreate("my_room");

  // Listen for state changes
  room.state.viewMap?.onChange(() => {
    renderViewMap(room.state.viewMap as ViewMap);
  });

  // Initial render
  if (room.state.viewMap) {
    renderViewMap(room.state.viewMap as ViewMap);
  }

  room.onLeave(() => {
    console.log("Disconnected from server");
  });
})();
