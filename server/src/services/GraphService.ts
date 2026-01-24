import { Graph } from "../schema/Graph";
export class GraphService {
    static consoleRenderGraph(graph: Graph) {
        const width = graph.getWidth();
        const height = graph.getHeight();
        
        console.log(`Graph Render (${width}x${height}):`);
        console.log('+' + '-'.repeat(width) + '+');
        
        for (let y = 0; y < height; y++) {
            let row = '|';
            for (let x = 0; x < width; x++) {
                const cell = graph.get(x, y);
                row += cell.getTag() === 'wall' ? '#' : ' ';
            }
            row += '|';
            console.log(row);
        }
        
        console.log('+' + '-'.repeat(width) + '+');
    }
}