# CloudUI

Monochrome React components with synthesized UI sounds, built on the Web Audio API. No audio files: every sound is a few lines of code.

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

## Usage

```tsx
import { Button } from 'cloudui-react'

export default function App() {
  return <Button>My Button</Button>
}
```

## Contribution

Yes please! See the [contributing guidelines](./CONTRIBUTING.md) for details.

## License

This project is licensed under the terms of the [MIT license](./LICENSE).
