// Docs for Pagination: the live demo and its entry on the Components page. Not part of what gets copied.
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { Pagination, type PaginationProps } from './pagination'

function PaginationDemo({ options }: { options: OptionValues }) {
  return (
    <Pagination
      total={20}
      defaultPage={6}
      label="Results pages"
      variant={options.variant as PaginationProps['variant']}
      size={options.size as PaginationProps['size']}
    />
  )
}

const pagination: ComponentEntry = {
  id: 'pagination',
  name: 'Pagination',
  category: 'Navigation',
  file: 'components/pagination/pagination.tsx',
  description: 'Move through pages of results. The row keeps its length as you go, and the current-page pill glides along.',
  options: [
    {
      id: 'variant',
      label: 'Style',
      default: 'ghost',
      choices: [
        { value: 'ghost', label: 'Ghost' },
        { value: 'soft', label: 'Soft' },
      ],
    },
    {
      id: 'size',
      label: 'Size',
      default: 'md',
      choices: [
        { value: 'sm', label: 'Small' },
        { value: 'md', label: 'Medium' },
        { value: 'lg', label: 'Large' },
      ],
    },
  ],
  Demo: PaginationDemo,
  usage: (values) => `import { Pagination } from '@/components/pagination/pagination'

<Pagination total={20} page={page} onPageChange={setPage} label="Results pages"${attrs(pagination, values)} />`,
}

export default pagination
