# Stockfish.js 19.0.1

This site ships the unmodified, lightweight single-threaded Stockfish.js engine.
It runs in a browser worker when a student or teacher starts game analysis.

- [Upstream release and binary provenance](https://github.com/nmrugg/stockfish.js/releases/tag/v19.0.1)
- [GNU General Public License version 3](Copying.txt)
- [Corresponding source and build scripts](stockfish.js-v19.0.1-source.tar.gz)
- [Network data used by the lightweight build](nn-61e7af4bb97d.nnue)
- [Upstream network provenance](https://tests.stockfishchess.org/nns?network_name=nn-61e7af4bb97d)

To rebuild, extract the source archive, put the network file in its `src`
directory, install the development dependencies with `npm install`, and run
`npm run build-single-lite` with GNU Make and Emscripten 6.0.9 available.
See the README in the source archive for compiler and build options.
