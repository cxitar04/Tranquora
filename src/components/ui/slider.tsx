import * as S from '@radix-ui/react-slider'

export function Slider({ value, onChange, min, max, label }: { value: number; onChange: (v: number) => void; min: number; max: number; label: string }) {
  return (
    <S.Root className="relative flex h-11 w-full touch-none select-none items-center" value={[value]} min={min} max={max} step={1} onValueChange={v => onChange(v[0])}>
      <S.Track className="relative h-2 grow rounded-pill bg-night border border-line">
        <S.Range className="absolute h-full rounded-pill bg-ink" />
      </S.Track>
      <S.Thumb aria-label={label} className="block h-7 w-7 rounded-pill border-2 border-night bg-ink shadow" />
    </S.Root>
  )
}
