package com.lovelonge.service;

import com.lovelonge.common.PageResult;
import com.lovelonge.entity.CmsFile;
import org.springframework.web.multipart.MultipartFile;

/**
 * 文件服务接口
 */
public interface CmsFileService {

    /**
     * 分页查询文件
     */
    PageResult<CmsFile> getPage(Integer current, Integer size);

    /**
     * 上传文件
     */
    CmsFile upload(MultipartFile file);

    /**
     * 删除文件
     */
    void delete(Long id);
}
