import { get, post, del } from '@/utils/request'
import type { PageResult, CmsFile, FileUploadResult, FileStats } from '@/types'

/**
 * 获取文件列表
 */
export function getFileList(params: {
    current?: number
    size?: number
    type?: string
    storageType?: string
}) {
    return get<PageResult<CmsFile>>('/files', params)
}

/**
 * 获取文件详情
 */
export function getFileById(id: number) {
    return get<CmsFile>(`/files/${id}`)
}

/**
 * 上传文件
 */
export function uploadFile(file: File) {
    const formData = new FormData()
    formData.append('file', file)
    return post<FileUploadResult>('/files/upload', formData)
}

/**
 * 批量上传文件
 */
export function uploadFileBatch(files: File[]) {
    const formData = new FormData()
    files.forEach(file => formData.append('files', file))
    return post<FileUploadResult[]>('/files/upload/batch', formData)
}

/**
 * 删除文件
 */
export function deleteFile(id: number) {
    return del(`/files/${id}`)
}

/**
 * 批量删除文件
 */
export function deleteFileBatch(ids: number[]) {
    return post('/files/batch-delete', ids)
}

/**
 * 获取文件统计信息
 */
export function getFileStats() {
    return get<FileStats>('/files/stats')
}

/**
 * 获取预签名URL
 */
export function getPresignedUrl(id: number, minutes: number = 60) {
    return get<string>(`/files/${id}/presigned-url`, { minutes })
}

/**
 * 获取图片处理URL
 */
export function getImageProcessUrl(id: number, params: {
    width?: number
    height?: number
    format?: string
}) {
    return get<string>(`/files/${id}/image-url`, params)
}

/**
 * AI 生成图片
 */
export function generateAIImage(prompt: string) {
    return post<{ imageUrl: string; prompt: string }>('/files/generate-image', { prompt })
}
