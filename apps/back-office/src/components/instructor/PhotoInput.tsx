import { DeleteOutlined, UploadOutlined } from '@ant-design/icons'
import { App, Button, Flex, Tooltip, Typography, Upload } from 'antd'
import { useState } from 'react'
import { InstructorAvatar } from '../InstructorAvatar'

const MAX_BYTES = 5 * 1024 * 1024
const ACCEPT = ['image/png', 'image/jpeg', 'image/webp']

interface Props {
  value?: string | null
  onChange?: (v: string | null) => void
  name?: string
  /** 사진을 올리고 저장된 주소를 돌려준다. 없으면 사진 변경을 '준비 중'으로 막는다 */
  onUpload?: (file: File) => Promise<string>
  /** 사진을 지운다 */
  onRemove?: () => Promise<void>
}

/**
 * 강사 사진 업로드·삭제 (Form.Item 제어 컴포넌트).
 * 사진은 올리거나 지우는 즉시 저장된다 — 폼의 저장 버튼과 별개다.
 */
export function PhotoInput({ value, onChange, name = '', onUpload, onRemove }: Props) {
  const { message } = App.useApp()
  const [busy, setBusy] = useState(false)
  const ready = Boolean(onUpload && onRemove)

  const run = async (task: () => Promise<string | null>, done: string) => {
    setBusy(true)
    try {
      onChange?.(await task())
      message.success(done)
    } catch (e) {
      message.error((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const buttons = (
    <Flex gap={8}>
      <Upload
        accept={ACCEPT.join(',')}
        showUploadList={false}
        disabled={!ready || busy}
        beforeUpload={(file) => {
          if (!ACCEPT.includes(file.type)) {
            message.error('이미지 파일(JPG·PNG·WEBP)만 올릴 수 있습니다.')
            return Upload.LIST_IGNORE
          }
          if (file.size > MAX_BYTES) {
            message.error('5MB 이하의 사진을 올려 주세요.')
            return Upload.LIST_IGNORE
          }
          void run(() => onUpload!(file), '사진을 저장했습니다.')
          return false
        }}
      >
        <Button icon={<UploadOutlined />} loading={busy} disabled={!ready}>
          사진 올리기
        </Button>
      </Upload>
      <Button
        icon={<DeleteOutlined />}
        disabled={!ready || busy || !value}
        onClick={() => void run(async () => (await onRemove!(), null), '사진을 지웠습니다.')}
      >
        삭제
      </Button>
    </Flex>
  )

  return (
    <Flex align="center" gap={12} wrap>
      <InstructorAvatar name={name} profileImageUrl={value ?? null} size={80} />
      <Flex vertical gap={4}>
        {ready ? buttons : <Tooltip title="준비 중인 기능입니다">{buttons}</Tooltip>}
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          JPG·PNG·WEBP, 5MB 이하. 정사각형 사진을 권장합니다. 올리거나 지우면 바로 저장됩니다.
        </Typography.Text>
      </Flex>
    </Flex>
  )
}
