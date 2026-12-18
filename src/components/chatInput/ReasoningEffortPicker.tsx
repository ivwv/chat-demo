import clsx from 'clsx'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useAnchoredPosition, useDismiss } from '../base/anchored.js'
import { IconCheckOutline16, IconSparkles16 } from '../base/icons.js'
import { useTranslate, type TranslationKey } from '../../i18n/index.js'
import { REASONING_EFFORTS, type ReasoningEffort } from '../../services/api/types.js'
import { setReasoningEffort, useSettings } from '../../services/settings.js'
import styles from './ReasoningEffortPicker.module.css'

const LEVEL_KEYS: Record<ReasoningEffort, TranslationKey> = {
  low: 'reasoningEffortLow',
  medium: 'reasoningEffortMedium',
  high: 'reasoningEffortHigh',
}

/**
 * 推理强度：选中的值会以标准 reasoning_effort 字段写入请求体，
 * 是否生效由模型接口决定，不做能力位拦截；与「深度思考」开关相互独立。
 */
export const ReasoningEffortPicker = ({
  labelClassName,
}: {
  /** 窄屏折叠文字时复用输入框的样式类 */
  labelClassName?: string
}) => {
  const t = useTranslate()
  const reasoningEffort = useSettings((state) => state.reasoningEffort)
  const [open, setOpen] = useState(false)
  const { anchorRef, floatingRef, position } = useAnchoredPosition<
    HTMLButtonElement,
    HTMLDivElement
  >(open, { side: 'top', align: 'start', maxHeight: 320, minSpace: 180 })
  useDismiss(open, [anchorRef, floatingRef], () => setOpen(false), { captureEscape: true })

  const options: (ReasoningEffort | null)[] = [null, ...REASONING_EFFORTS]

  return (
    <>
      <button
        ref={anchorRef}
        type="button"
        className={clsx(styles.trigger, reasoningEffort && styles.triggerActive)}
        aria-label={t('reasoningEffort')}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <IconSparkles16 />
        <span className={labelClassName ?? styles.label}>
          {reasoningEffort
            ? t('reasoningEffortActive', { level: t(LEVEL_KEYS[reasoningEffort]) })
            : t('reasoningEffort')}
        </span>
      </button>
      {open
        ? createPortal(
            <div
              ref={floatingRef}
              className={styles.menu}
              style={position ?? undefined}
              role="menu"
            >
              <div className={styles.list}>
                {options.map((option) => {
                  const selected = option === reasoningEffort
                  return (
                    <button
                      key={option ?? 'off'}
                      type="button"
                      role="menuitemradio"
                      aria-checked={selected}
                      className={clsx(styles.option, selected && styles.optionSelected)}
                      onClick={() => {
                        setReasoningEffort(option)
                        setOpen(false)
                      }}
                    >
                      <span className={styles.optionName}>
                        {option ? t(LEVEL_KEYS[option]) : t('reasoningEffortOff')}
                      </span>
                      {option ? <code className={styles.optionValue}>{option}</code> : null}
                      {selected ? <IconCheckOutline16 /> : null}
                    </button>
                  )
                })}
              </div>
              <div className={styles.hint}>{t('reasoningEffortHint')}</div>
            </div>,
            document.body
          )
        : null}
    </>
  )
}
