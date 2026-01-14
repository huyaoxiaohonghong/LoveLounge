package com.lovelonge.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.lovelonge.common.PageResult;
import com.lovelonge.entity.CmsFile;
import com.lovelonge.exception.BusinessException;
import com.lovelonge.mapper.CmsFileMapper;
import com.lovelonge.service.CmsFileService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;

/**
 * 文件服务实现
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class CmsFileServiceImpl implements CmsFileService {

    private final CmsFileMapper fileMapper;

    @Value("${file.upload-path:./uploads/}")
    private String uploadPath;

    @Override
    public PageResult<CmsFile> getPage(Integer current, Integer size) {
        Page<CmsFile> page = new Page<>(current, size);
        Page<CmsFile> result = fileMapper.selectPage(page,
                new LambdaQueryWrapper<CmsFile>()
                        .orderByDesc(CmsFile::getCreateTime));
        return new PageResult<>(result.getTotal(), result.getCurrent(), result.getSize(), result.getRecords());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public CmsFile upload(MultipartFile file) {
        if (file.isEmpty()) {
            throw new BusinessException("文件不能为空");
        }

        String originalFilename = file.getOriginalFilename();
        String extension = originalFilename != null && originalFilename.contains(".")
                ? originalFilename.substring(originalFilename.lastIndexOf("."))
                : "";

        String newFileName = UUID.randomUUID().toString().replace("-", "") + extension;
        String filePath = uploadPath + newFileName;
        String fileUrl = "/uploads/" + newFileName;

        try {
            // 创建目录
            Path dirPath = Paths.get(uploadPath);
            if (!Files.exists(dirPath)) {
                Files.createDirectories(dirPath);
            }

            // 保存文件
            Files.copy(file.getInputStream(), Paths.get(filePath));

            // 保存记录
            CmsFile cmsFile = new CmsFile();
            cmsFile.setName(newFileName);
            cmsFile.setOriginalName(originalFilename);
            cmsFile.setPath(filePath);
            cmsFile.setUrl(fileUrl);
            cmsFile.setSize(file.getSize());
            cmsFile.setType(file.getContentType());

            fileMapper.insert(cmsFile);

            return cmsFile;
        } catch (IOException e) {
            log.error("文件上传失败", e);
            throw new BusinessException("文件上传失败");
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void delete(Long id) {
        CmsFile file = fileMapper.selectById(id);
        if (file != null) {
            // 删除物理文件 (可选，根据业务需求)
            try {
                Files.deleteIfExists(Paths.get(file.getPath()));
            } catch (IOException e) {
                log.warn("物理文件删除失败: {}", file.getPath());
            }

            fileMapper.deleteById(id);
        }
    }
}
