import { Room, Client } from "@colyseus/core";
import { MyState } from "../schema/MyState";
import { Graph } from "../schema/Graph";
import { Bootstrap } from "../services/Bootstrap";
import { EntityObject } from "../schema/EntityObject";
import { EntityService } from "../services/EntityService";
import { Action } from "../services/Action";

export class MyRoom extends Room<MyState> {
  player: EntityObject;
  maxClients = 4;
  state = new MyState();

  onCreate (options: any) {
    
console.log(`
    _    _      _
   / \\  | | ___| |__   ___  ___ ___  _   _ ___| |_ 
  / A \\ | |/ __|  _ \\ / _ \\/ _ ' _ \\| | | / __| __|
 / / \\ \\| | (__| | | |  __/ | | | | | |_| \\__ \\ |_ 
/_/   \\_\\_|\\___|_| |_|\\___|_| |_| |_|\\__, |___/\\__|
                                     |___/ 
`);


    this.onMessage("type", (client, message) => {
      //
      // handle "type" message
      //
    });
  }


  onJoin (client: Client, options: any) {
    // const bootStrap = new Bootstrap(this.state);
    const boot = new Bootstrap();
    this.player = boot.build(this.state);
    this.callOnMessages(client);
  }

  callOnMessages(client: Client) {

    this.onMessage('get_player', () => {
      console.log(this.player.toObject());
      client.send('update', { type: 'player', data: this.player.toObject() });
    });

    this.onMessage('get_inventory', (data: any) => {
      // const vent = this.player.getInventoryData();
      const inventoryObjects = this.player.getChildren().map(child => ({
        ...child
      }));
      // client.send('update', { type: 'inventory', data: inventoryObjects });
    });

    this.onMessage("move", (client: Client, data: any) => {
      // this.playerService.addToQueue(action);
      const x =this.player.x + data.x;
      const y =this.player.y + data.y;
      // console.log('called move entity',x,y);
      EntityService.move(this.player, x, y, this.state.map);
      Graph.createView(this.state.map, this.state.viewMap, this.player.x, this.player.y);
    });


    this.onMessage("auto_move", (data: any) => {

    });

  }
  onLeave (client: Client, consented: boolean) {
    console.log(client.sessionId, "left!");
  }

  onDispose() {
    console.log("room", this.roomId, "disposing...");
  }

}
