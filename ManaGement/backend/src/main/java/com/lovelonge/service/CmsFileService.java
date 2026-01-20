package com.lovelonge.service;

import com.lovelonge.common.PageResult;
import com.lovelonge.dto.FileUploadResultDTO;
import com.lovelonge.vo.FileStatsVO;
import com.lovelonge.vo.FileVO;
import org.springframework.web.multipart.MultipartFile;

import java.time.Duration;
import java.util.List;

/**
 * 文件服务接口
 */
public interface CmsFileService {

    /**
     * 分页查询文件
     */
    PageResult<FileVO> getPage(Integer current, Integer size, String type, String storageType);

    /**
     * 上传文件
     */
    FileUploadResultDTO upload(MultipartFile file);

    /**
     * 批量上传文件
     */
    List<FileUploadResultDTO> uploadBatch(List<MultipartFile> files);

    /**
     * 删除文件
     */
    void delete(Long id);

    /**
     * 批量删除文件
     */
    void deleteBatch(List<Long> ids);

    /**
     * 获取文件详情
     */
    FileVO getById(Long id);

    /**
     * 获取文件预签名URL（临时访问）
     */
    String getPresignedUrl(Long id, Duration duration);

    /**
     * 获取文件统计信息
     */
    FileStatsVO getStats();

    /**
     * 获取图片处理URL（仅Bitiful存储支持）
     * 
     * @param id     文件ID
     * @param width  缩放宽度
     * @param height 缩放高度
     * @param format 输出格式（webp, jpg, png等）
     */
    String getImageProcessUrl(Long id, Integer width, Integer height, String format);

    /**
     * AI生成图片并保存到存储
     * 
     * @param prompt 图片描述
     * @return 上传结果
     */
    FileUploadResultDTO generateAndSaveImage(String prompt);
}
