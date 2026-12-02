// Typography primitives that map 1:1 to the classes in brand.css.
// Using these keeps every page on the same scale; the `as` prop changes the tag, never the look.
import type { ElementType, HTMLAttributes } from 'react'

type TProps = HTMLAttributes<HTMLElement> & { as?: ElementType }

const make = (cls: string, defaultTag: ElementType) =>
  function T({ as: Tag = defaultTag, className = '', ...rest }: TProps) {
    return <Tag className={className ? `${cls} ${className}` : cls} {...rest} />
  }

export const Display = make('t-display', 'h1') // hero headline, once per page
export const Closing = make('t-closing', 'h2') // footer-sized closing headline
export const Headline = make('t-headline font-black', 'h2') // big centered section opener
export const Heading = make('h2 font-bold', 'h2') // section title
export const Figure = make('t-figure font-bold', 'div') // big number / price
export const Title = make('t-h3 font-bold', 'h3') // card / item title
export const Lede = make('t-lede', 'p') // intro paragraph under Display
export const Small = make('t-small', 'p') // card body
export const Caption = make('t-caption', 'p')
export const Fine = make('t-fine', 'p') // legal / footnote
