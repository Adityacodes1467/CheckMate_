// Babel is used ONLY by Jest (Vite compiles the app itself).
// Jest runs in Node, so modern syntax is compiled for the current Node
// version and JSX is compiled with React's automatic runtime.
module.exports = {
    presets: [
        ["@babel/preset-env", { targets: { node: "current" } }],
        ["@babel/preset-react", { runtime: "automatic" }],
    ],
};
