import _, { isNumber, uniqueId } from 'lodash';

/**
 * Needle - Utility for matching sprite IDs against lookup patterns.
 * Performs partial string matching where all parts must be found in a sprite ID.
 */
export class Needle {
    /**
     * Searches for sprite IDs that match all provided pattern parts
     * @param {string[]} parts - Array of strings that must all appear in the sprite ID
     * @param {any} haystack - MapSchema keys iterator of sprite IDs to search
     * @returns {string[]} Array of matching sprite IDs
     */
    static needle(parts: string[], haystack: any): any {
        // Convert MapSchema keys iterator to array using spread operator
        const haystackArray = [...haystack];
        const result = _.filter(haystackArray, (item) => {
            return _.every(parts, (part) => item.includes(part));
        });
        return result;
    }
}
