# CloudUI

Open-source, monochrome React components with synthesized UI sounds, built on the Web Audio API. No audio files: every sound is a few lines of code. Every component is free under the MIT license.

Please refer to the [documentation](https://cloudui-ten.vercel.app/) for more information.

## Installation

CloudUI needs React 19 and Tailwind CSS v4.

```sh
npm i cloudui-react
# or
pnpm add cloudui-react
```

Add the styles to your main CSS file, right after Tailwind:

```css
@import "tailwindcss";
@import "cloudui-react/styles";
```

The styles only touch CloudUI components. Everything they add is prefixed with `cui` (`--cui-fg`, `bg-cui-surface`, `data-cui-theme`), so your fonts, colors, `dark:` variant and page styles stay yours. Components take your app's font.

## Usage

```tsx
import { Button } from 'cloudui-react'

export default function App() {
  return <Button>My Button</Button>
}
```

## Contribution

Yes please! Issues and pull requests are welcome on [GitHub](https://github.com/3stannn/thock-ui). See the [contributing guidelines](./CONTRIBUTING.md) to run the docs site locally and add components or sounds.

## License

This project is licensed under the terms of the [MIT license](./LICENSE).
