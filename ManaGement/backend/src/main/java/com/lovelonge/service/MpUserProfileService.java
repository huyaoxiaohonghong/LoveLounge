package com.lovelonge.service;

import com.lovelonge.dto.MpProfileDTO;
import com.lovelonge.vo.MpUserVO;
import org.springframework.web.multipart.MultipartFile;

/**
 * 小程序用户资料服务接口
 */
public interface MpUserProfileService {

    /**
     * 更新用户资料
     *
     * @param userId 用户ID
     * @param dto    资料DTO
     * @return 更新后的用户信息
     */
    MpUserVO updateProfile(Long userId, MpProfileDTO dto);

    /**
     * 上传头像
     *
     * @param userId 用户ID
     * @param file   头像文件
     * @return 头像URL
     */
    String uploadAvatar(Long userId, MultipartFile file);
}
