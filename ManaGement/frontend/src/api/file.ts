import { get, post, del } from '@/utils/request'
import type { PageResult, CmsFile } from '@/types'

/**
 * 获取文件列表
 */
export function getFileList(params: { current?: number; size?: number }) {
    return get<PageResult<CmsFile>>('/files', params)
}

/**
 * 上传文件
 */
export function uploadFile(file: File) {
    const formData = new FormData()
    formData.append('file', file)
    return post<CmsFile>('/files/upload', formData)
}

/**
 * 删除文件
 */
export function deleteFile(id: number) {
    return del(`/files/${id}`)
}
