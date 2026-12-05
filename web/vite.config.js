import {defineConfig} from "vite";
import react from "@vitejs/plugin-react";

// Port 8000 keeps the same origin as the old page, so saved games and settings in localStorage stay.
// The build is served by GitHub Pages under /chess/.
export default defineConfig(({command})=>({
  plugins:[react()],
  base:command==="build"?"/chess/":"/",
  server:{port:8000,strictPort:true},
  preview:{port:8000,strictPort:true},
  worker:{format:"es"},
}));
