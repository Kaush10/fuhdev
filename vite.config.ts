import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: {
    modulePreload: false,
    rolldownOptions: {
      output: {
        codeSplitting: {
          includeDependenciesRecursively: false,
          groups: [
            { name: 'three', test: /three\.core\.js$/ },
            { name: 'renderer', test: /three\.module\.js$/ },
          ],
        },
      },
    },
  },
})
