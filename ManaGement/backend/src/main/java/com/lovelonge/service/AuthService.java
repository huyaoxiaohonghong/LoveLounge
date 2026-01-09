package com.lovelonge.service;

import com.lovelonge.dto.LoginDTO;
import com.lovelonge.vo.LoginUserVO;

/**
 * 认证服务接口
 */
public interface AuthService {

    /**
     * 用户登录
     *
     * @param loginDTO 登录信息
     * @return Token
     */
    String login(LoginDTO loginDTO);

    /**
     * 获取当前登录用户信息
     *
     * @return 用户信息
     */
    LoginUserVO getUserInfo();

    /**
     * 用户登出
     */
    void logout();
}
