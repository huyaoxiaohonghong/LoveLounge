package com.lovelonge.service;

import com.lovelonge.entity.CmsTag;
import java.util.List;

/**
 * 标签服务接口
 */
public interface CmsTagService {

    /**
     * 获取所有标签
     */
    List<CmsTag> getAllTags();

    /**
     * 根据ID获取标签
     */
    CmsTag getById(Long id);

    /**
     * 创建标签
     */
    void create(CmsTag tag);

    /**
     * 更新标签
     */
    void update(CmsTag tag);

    /**
     * 删除标签
     */
    void delete(Long id);
}
