package com.lovelonge.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.lovelonge.entity.CmsFile;
import org.apache.ibatis.annotations.Select;

/**
 * 文件 Mapper
 */
public interface CmsFileMapper extends BaseMapper<CmsFile> {

    /**
     * 统计总文件大小
     */
    @Select("SELECT COALESCE(SUM(size), 0) FROM cms_file WHERE deleted = 0")
    Long sumTotalSize();

    /**
     * 按存储类型统计文件数量
     */
    @Select("SELECT COUNT(*) FROM cms_file WHERE deleted = 0 AND storage_type = #{storageType}")
    Long countByStorageType(String storageType);

    /**
     * 统计图片文件数量
     */
    @Select("SELECT COUNT(*) FROM cms_file WHERE deleted = 0 AND type LIKE 'image/%'")
    Long countImageFiles();

    /**
     * 统计视频文件数量
     */
    @Select("SELECT COUNT(*) FROM cms_file WHERE deleted = 0 AND type LIKE 'video/%'")
    Long countVideoFiles();
}
