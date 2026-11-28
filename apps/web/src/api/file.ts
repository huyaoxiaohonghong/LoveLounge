import { get, post, del } from '@/utils/request'
import type { PageResult, CmsFile, FileUploadResult, FileStats } from '@/types'

export function getFileList(params: {
  current?: number
  size?: number
  type?: string
  storageType?: string
  keyword?: string
}) {
  return get<PageResult<CmsFile>>('/files', params)
}

export function getFileById(id: number) {
  return get<CmsFile>(`/files/${id}`)
}

export function uploadFile(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return post<FileUploadResult>('/files/upload', formData)
}

export function uploadFileBatch(files: File[]) {
  const formData = new FormData()
  files.forEach((file) => formData.append('files', file))
  return post<FileUploadResult[]>('/files/upload/batch', formData)
}

export function deleteFile(id: number) {
  return del(`/files/${id}`)
}

export function deleteFileBatch(ids: number[]) {
  return post('/files/batch-delete', ids)
}

export function getFileStats() {
  return get<FileStats>('/files/stats')
}

export function generateAIImage(prompt: string) {
  return post<FileUploadResult & { imageUrl: string; prompt: string }>('/files/generate-image', { prompt })
}
