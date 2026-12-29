# 重排、换对象与保存冲突

把一组可编辑的标题按名称排序。用户正在修改第二行，排序后这条记录到了第一行，此时草稿应跟着记录走。随后有人从别处更新了同一条记录，界面应保留草稿并提示冲突。

## 三种身份各管一件事

| 问题 | 判断依据 | 发生变化时 |
| --- | --- | --- |
| 还在编辑同一次打开的内容吗 | 父节点下的组件类型和稳定的编辑会话键 | 重排沿用键。放弃后重开分配新键，只重置这个编辑器 |
| 本次修改基于哪份数据 | 首次编辑时的记录标识和修订 | 后续刷新保留草稿，基准过期就停止提交 |
| 哪个结果可以结束等待 | 发出操作时的会话和请求标识 | 旧请求不能关闭新编辑器，也不能清除它的错误 |

同一标识有时能兼任几个角色。例如，列表里每条记录只出现一次，且关闭就卸载编辑器，可以直接用记录标识作 `key`。重新打开同一记录时，旧请求仍可能返回，单靠记录标识无法区分两次打开。

## 一个可嵌入的编辑器

下例采用显式保存。调用方提供最新记录和提交状态，负责核准写入、拒绝重复请求，并在成功后更新记录、结束本次编辑。组件只持有尚未提交的草稿。示例中的类型与名称仅用于说明这份契约。

```tsx
import { useState } from 'react'

type Item = Readonly<{ id: string; revision: number; title: string }>
type Submission =
  | { phase: 'idle' }
  | { phase: 'saving' }
  | { phase: 'failed'; message: string }

type EditorProps = {
  item: Item
  submission: Submission
  onSave: (draft: Item) => void
  onCancel: (draft: Item | null) => void
}

function TitleEditor({ item, submission, onSave, onCancel }: EditorProps) {
  const [draft, setDraft] = useState<Item | null>(null)
  const saving = submission.phase === 'saving'
  const stale = draft !== null &&
    (draft.id !== item.id || draft.revision !== item.revision)
  const canSave = !saving && !stale && draft !== null && draft.title.trim() !== ''

  return (
    <form
      aria-label={`修改标题（${item.id}）`}
      onSubmit={event => {
        event.preventDefault()
        if (draft && canSave) onSave(draft)
      }}
    >
      <label>
        标题
        <input
          value={draft?.title ?? item.title}
          readOnly={saving}
          onChange={event => setDraft({
            ...(draft ?? item),
            title: event.currentTarget.value,
          })}
        />
      </label>
      <button type="submit" disabled={!canSave}>{saving ? '保存中' : '保存'}</button>
      <button type="button" disabled={saving} onClick={() => onCancel(draft)}>取消</button>
      {stale && <p role="alert">原记录已更新，请先核对草稿。</p>}
      {!stale && submission.phase === 'failed' && <p role="alert">{submission.message}</p>}
    </form>
  )
}

export function TitleList({ rows }: {
  rows: readonly (EditorProps & { editId: string })[]
}) {
  return rows.map(({ editId, ...props }) => <TitleEditor key={editId} {...props} />)
}
```

## 调用方怎样配合

- 创建编辑会话时确定 `editId`，让 `onSave` 和 `onCancel` 绑定到本次会话。仅重排时保持该键。不要每次渲染重新分配，也不要让每次后台刷新都改变键。
- `draft === null` 表示还没开始编辑，此时显示最新标题。用户把文字全部删掉也是一次编辑，空字符串要照常显示。首次输入后保留原始修订，不能每次按键都换成最新修订。
- 调用方在写入前复核目标与基准修订。写入失败时维持会话并传回可展示的错误。收到成功回执后，先按实际结果更新对应记录，再结束仍与该请求匹配的编辑会话。
- 取消时由调用方依据 `onCancel` 收到的草稿判断是否需要确认放弃。切换到另一条记录前，明确保存、放弃或另存草稿。筛选、分页和虚拟列表若会卸载行，且要求返回后继续编辑，把草稿按会话保存在行外。稳定的 `key` 无法让已卸载的组件[保留状态](https://react.dev/learn/preserving-and-resetting-state)。
