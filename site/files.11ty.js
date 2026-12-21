// Writes the data file, the feed and the agent prompt prepared in site/_data/registry.js.
export default class {
  data () {
    return { pagination: { data: 'registry.files', size: 1, alias: 'file' }, permalink: (data) => data.file.path, eleventyExcludeFromCollections: true, layout: false }
  }

  render (data) { return data.file.body }
}
