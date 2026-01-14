package com.lovelonge.service.impl;

import com.lovelonge.dto.MpProfileDTO;
import com.lovelonge.entity.SysUser;
import com.lovelonge.exception.BusinessException;
import com.lovelonge.mapper.SysUserMapper;
import com.lovelonge.service.MpUserProfileService;
import com.lovelonge.vo.MpUserVO;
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
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * 小程序用户资料服务实现
 * 使用 sys_user 表，与管理后台共享用户体系
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class MpUserProfileServiceImpl implements MpUserProfileService {

    private final SysUserMapper sysUserMapper;

    @Value("${file.upload-path:./uploads/}")
    private String uploadPath;

    @Override
    @Transactional(rollbackFor = Exception.class)
    public MpUserVO updateProfile(Long userId, MpProfileDTO dto) {
        SysUser user = sysUserMapper.selectById(userId);
        if (user == null) {
            throw new BusinessException("用户不存在");
        }

        // 更新字段
        if (dto.getNickname() != null && !dto.getNickname().trim().isEmpty()) {
            user.setNickname(dto.getNickname().trim());
        }
        if (dto.getAvatar() != null) {
            user.setAvatar(dto.getAvatar());
        }
        if (dto.getEmail() != null) {
            user.setEmail(dto.getEmail().trim().isEmpty() ? null : dto.getEmail().trim());
        }

        user.setUpdateTime(LocalDateTime.now());
        sysUserMapper.updateById(user);

        log.info("用户资料更新成功: userId={}", userId);

        // 返回更新后的用户信息
        return convertToVO(user);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public String uploadAvatar(Long userId, MultipartFile file) {
        SysUser user = sysUserMapper.selectById(userId);
        if (user == null) {
            throw new BusinessException("用户不存在");
        }

        // 验证文件
        if (file.isEmpty()) {
            throw new BusinessException("请选择文件");
        }

        String originalFilename = file.getOriginalFilename();
        if (originalFilename == null) {
            throw new BusinessException("文件名不能为空");
        }

        // 验证文件类型
        String extension = originalFilename.substring(originalFilename.lastIndexOf(".")).toLowerCase();
        if (!extension.matches("\\.(jpg|jpeg|png|gif|webp)")) {
            throw new BusinessException("只支持 jpg/jpeg/png/gif/webp 格式的图片");
        }

        // 生成新文件名
        String newFileName = "avatar_" + userId + "_" + UUID.randomUUID().toString().substring(0, 8) + extension;
        String avatarDir = uploadPath + "avatars/";

        try {
            // 创建目录
            Path dirPath = Paths.get(avatarDir);
            if (!Files.exists(dirPath)) {
                Files.createDirectories(dirPath);
            }

            // 保存文件
            Path filePath = Paths.get(avatarDir + newFileName);
            file.transferTo(filePath.toFile());

            // 生成访问URL
            String avatarUrl = "/uploads/avatars/" + newFileName;

            // 更新用户头像
            user.setAvatar(avatarUrl);
            user.setUpdateTime(LocalDateTime.now());
            sysUserMapper.updateById(user);

            log.info("头像上传成功: userId={}, url={}", userId, avatarUrl);
            return avatarUrl;
        } catch (IOException e) {
            log.error("头像上传失败", e);
            throw new BusinessException("头像上传失败，请稍后重试");
        }
    }

    /**
     * 转换为 VO
     */
    private MpUserVO convertToVO(SysUser user) {
        MpUserVO vo = new MpUserVO();
        vo.setId(user.getId());
        vo.setUniqueId("LV-" + String.format("%08X", user.getId()));
        vo.setUsername(user.getUsername());
        vo.setNickname(user.getNickname());
        vo.setAvatar(user.getAvatar());
        vo.setEmail(user.getEmail());
        vo.setGender(0);
        return vo;
    }
}
