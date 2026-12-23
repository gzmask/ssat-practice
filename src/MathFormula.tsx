import { useLayoutEffect, useRef } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'

export default function MathFormula({ tex }: { tex: string }) {
  const el = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    katex.render(tex, el.current!, { trust: false, displayMode: true })
  }, [tex])
  return <div ref={el} />
}
