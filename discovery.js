// These entry points cover animals, plant life, landscapes and the things people make.
const discoveryRoots = [
  ['Street furniture', 'bench|street|park|stop|sidewalk'],
  ['School buildings', 'desks|classroom|hallway|schoolyard'],
  ['Rooms', 'room|inside|table|windows|chairs'],
  ['Housekeeping', 'clothes|drying|washing|hanging|room'],
  ['Laundry', 'clothes|drying|washing|hanging|line'],
  ['Furniture', 'chairs|table|desks|room|wooden'],
  ['Kitchenware', 'cooking|table|wooden|filled|preparing'],
  ['Cooking techniques', 'cooking|baking|pot|dough|preparing'],
  ['Bread', 'bakery|dough|oven|basket|sliced'],
  ['Street food', 'stall|market|cooking|served|vendor'],
  ['Retail markets', 'market|stalls|selling|baskets|vendor'],
  ['Playgrounds', 'playground|park|slide|swing'],
  ['Public libraries', 'bookshelves|reading|inside|books'],
  ['Garden types', 'garden|pond|path|flowers|trees'],
  ['Urban public parks', 'people|bench|pond|walking|trees'],
  ['Pedestrian infrastructure', 'street|crossing|walking|path'],
  ['Footbridges', 'bridge|river|stream|path'],
  ['Tram transport', 'street|tram|stop|passing'],
  ['Cycling', 'bicycles|parked|riding|street'],
  ['Textile arts', 'weaving|cloth|loom|thread|making'],
  ['Handicrafts', 'making|handmade|wooden|weaving'],
  ['Ceramics', 'pottery|pots|glaze|making|firing'],
  ['Domestic animals', 'resting|sleeping|with|young|playing'],
  ['Outdoor recreation', 'playing|walking|standing|sitting|park'],

  ['Birds by common name', 'chick|nest|juvenile|feeding|perch'],
  ['Flightless birds', 'chick|nest|juvenile|flock'],
  ['Animal behavior', 'young|nest|group|play|tool'],
  ['Animal intelligence', 'tool|play|young|carrying'],
  ['Marine mammals', 'calf|pup|pod|resting|swimming'],
  ['Coral reef fish', 'reef|pair|school|swimming'],
  ['Bioluminescent organisms', 'glow|light|luminous'],
  ['Pollinators', 'flower|pollen|feeding'],
  ['Carnivorous plants', 'flower|leaf|pitcher'],
  ['Orchids', 'flower|bloom|cluster'],
  ['Atmospheric optical phenomena', 'sun|cloud|mountain|halo|rainbow'],
  ['Cloud types', 'sunset|mountain|sky|cloud'],
  ['Ice formations', 'snow|ice|river|lake'],
  ['Natural arches', 'arch|sandstone|sunset'],
  ['Sea caves', 'cave|coast|sea'],
  ['Hot springs', 'spring|pool|water|terrace'],
  ['Waterfalls', 'falls|cascade|forest|rainbow'],
  ['Garden features', 'garden|flower|tree|water'],
  ['Traditional toys', 'wooden|handmade|children|traditional'],
  ['Kinetic sculptures', 'sculpture|motion|wind'],
  ['Optical toys', 'zoetrope|display|disc|view'],
];

function createDiscovery(request, shuffle) {
  const sources = shuffle(discoveryRoots).map(([category, keywords]) => ({
    category: 'Category:' + category,
    keywords,
    depth: 0,
  }));
  const visited = new Set(sources.map(({ category }) => category));
  let subcategories = 0;

  return {
    get exhausted() { return sources.length === 0; },
    async discover() {
      const source = sources.shift();
      if (!source) return [];
      let result;
      try {
        result = await request({
          action: 'query',
          generator: 'categorymembers',
          gcmtitle: source.category,
          gcmtype: source.depth === 0 ? 'page|subcat' : 'page',
          gcmnamespace: source.depth === 0 ? '0|14' : '0',
          gcmlimit: '32',
          redirects: '1',
          prop: 'pageimages',
          piprop: 'thumbnail',
          pithumbsize: '500',
          pilimit: '32',
          pilicense: 'free',
          ...source.continuation,
        });
      } catch (error) {
        sources.push(source);
        throw error;
      }

      if (result.continue) sources.push({ ...source, continuation: result.continue });
      const pages = shuffle(result.query?.pages ?? []);
      if (source.depth === 0) {
        const children = pages.filter(({ ns, title }) => ns === 14 && typeof title === 'string' &&
          !visited.has(title) && !hasInappropriateContent(title) && !/\b(?:lists?|stubs?|templates?|by (?:year|country|location)|culture|fiction|extinct|fossil)\b/i.test(title));
        for (const { title } of children.slice(0, Math.min(5, 64 - subcategories))) {
          visited.add(title);
          sources.push({ category: title, keywords: source.keywords, depth: 1 });
          subcategories++;
        }
      }

      return pages.filter(({ ns, title, thumbnail }) => {
        if (ns !== 0 || typeof title !== 'string' || !thumbnail?.source) return false;
        if (hasInappropriateContent(title, thumbnail.source)) return false;
        if (!/\.jpe?g(?:\?|$)|\.png(?:\?|$)|\.webp(?:\?|$)/i.test(thumbnail.source) ||
          !thumbnail.source.includes('/wikipedia/commons/')) return false;
        return !/^(?:List of|Index of|Glossary of|History of)\b|\((?:disambiguation|surname)\)$/i.test(title);
      }).map(({ title, pageid }) => ({ title, pageId: pageid, keywords: source.keywords, theme: source.category }));
    },
  };
}
