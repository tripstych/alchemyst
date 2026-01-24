// /**
//  * IMPORTANT:
//  * ---------
//  * Do not manually edit this file if you'd like to host your server on Colyseus Cloud
//  *
//  * If you're self-hosting (without Colyseus Cloud), you can manually
//  * instantiate a Colyseus Server as documented here:
//  *
//  * See: https://docs.colyseus.io/server/api/#constructor-options
//  */


// // override console.trace
// const _consoleTrace = console.trace;
// console.trace = (...args: any[]) => {
//     const trace = new Error().stack.split("\n").slice(2).join("\n");
//     _consoleTrace(`[${new Date().toISOString()}] ${args.join(" ")}\n${trace}`);
// };

// // override console.log
// const _consoleLog = console.log;
// console.log = (...args: any[]) => {
//     if (typeof args[0] === "string") {
//         _consoleLog(`[${new Date().toISOString()}] ${args[0]}`, ...args.slice(1));
//         console.trace();
//     } else {
//         _consoleLog(...args);
//     }
// };



import { listen } from "@colyseus/tools";

// Import Colyseus config
import app from "./app.config";

// Create and listen on 2567 (or PORT environment variable.)
listen(app);
