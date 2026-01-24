import * as _ from 'lodash';
import * as fs from 'fs';
import * as path from 'path';
import { Alchemy } from './Alchemy';

export class DictionaryElement {
  word: string = "";
  origin_word: string = "";
  tile_id: string = "";
  weight: number = 0;
  damage: number = 0;
  definition: string = "";
  type: string = "";
  info: any = {};
  alchemy: Alchemy;
}

export class Dictionary {
  private static _instance: Dictionary;
  static elements: Map<string, DictionaryElement> = new Map();

  constructor() {
      Dictionary.loadDictionary();
  }

  static get instance(): Dictionary {
    if (!Dictionary._instance) {
      Dictionary._instance = new Dictionary();
    }
    return Dictionary._instance;
  }

  static loadDictionary(): void {
    try {
      const dictionaryPath = path.resolve(__dirname, '../config/dictionary.json');
      const dictionaryData = JSON.parse(fs.readFileSync(dictionaryPath, 'utf8'));

      Dictionary.elements = new Map(Object.entries(dictionaryData).map(([key, value]: [string, any]) => [
        key,
        Dictionary.createDictionaryElement(value, key)
      ]));

      console.log("-".repeat(80));
      console.log(`📖 Loaded ${this.elements.size} dictionary elements`);
      console.log("=".repeat(80));
    } catch (error) {
      console.error('Failed to load dictionary:', error);
    }
  }

  private static createDictionaryElement(data: object, key: string): DictionaryElement {
    const element = new DictionaryElement();
    Object.assign(element, data);
    return element;
  }

  find(query: any): DictionaryElement[] {
    return _.filter(Array.from(Dictionary.elements.values()), query);
  }
  static Find(query: any): DictionaryElement[] {
    return _.filter(Array.from(Dictionary.elements.values()), query);
  }

}

// Force instantiation on module load to trigger loadDictionary()
Dictionary.instance;