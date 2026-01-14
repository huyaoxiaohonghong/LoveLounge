package com.lovelonge.service;

import com.lovelonge.dto.MpLoginDTO;
import com.lovelonge.dto.MpRegisterDTO;
import com.lovelonge.vo.MpUserVO;

import java.util.Map;

/**
 * 小程序认证服务接口
 */
public interface MpAuthService {

    /**
     * 用户注册
     *
     * @param dto 注册信息
     * @return token 和用户信息
     */
    Map<String, Object> register(MpRegisterDTO dto);

    /**
     * 用户登录
     *
     * @param dto 登录信息
     * @return token 和用户信息
     */
    Map<String, Object> login(MpLoginDTO dto);

    /**
     * 获取用户信息
     *
     * @param userId 用户ID
     * @return 用户信息
     */
    MpUserVO getUserInfo(Long userId);

    /**
     * 更新用户信息
     *
     * @param userId   用户ID
     * @param nickname 昵称
     * @param avatar   头像
     */
    void updateUserInfo(Long userId, String nickname, String avatar);
}
