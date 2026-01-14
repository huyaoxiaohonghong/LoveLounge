package com.lovelonge.service.impl;

import com.lovelonge.dto.MpLoginDTO;
import com.lovelonge.dto.MpRegisterDTO;
import com.lovelonge.entity.SysUser;
import com.lovelonge.exception.BusinessException;
import com.lovelonge.mapper.SysUserMapper;
import com.lovelonge.security.JwtTokenProvider;
import com.lovelonge.service.MpAuthService;
import com.lovelonge.vo.MpUserVO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

/**
 * 小程序认证服务实现
 * 使用 sys_user 表，与管理后台共享用户体系
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class MpAuthServiceImpl implements MpAuthService {

    private final SysUserMapper sysUserMapper;
    private final JwtTokenProvider jwtTokenProvider;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Map<String, Object> register(MpRegisterDTO dto) {
        // 1. 检查用户名是否已存在
        SysUser existUser = sysUserMapper.selectByUsername(dto.getUsername());
        if (existUser != null) {
            throw new BusinessException("用户名已存在");
        }

        // 2. 创建用户
        SysUser user = new SysUser();
        user.setUsername(dto.getUsername());
        user.setPassword(passwordEncoder.encode(dto.getPassword()));
        user.setNickname(dto.getNickname() != null ? dto.getNickname() : dto.getUsername());
        user.setStatus(1);
        user.setCreateTime(LocalDateTime.now());
        user.setUpdateTime(LocalDateTime.now());

        sysUserMapper.insert(user);
        log.info("新用户注册成功: username={}, id={}", user.getUsername(), user.getId());

        // 3. 生成 JWT Token（小程序用户使用 mp: 前缀区分）
        String token = jwtTokenProvider.generateToken("mp:" + user.getId());

        // 4. 构建返回结果
        Map<String, Object> result = new HashMap<>();
        result.put("token", token);
        result.put("userInfo", convertToVO(user));

        return result;
    }

    @Override
    public Map<String, Object> login(MpLoginDTO dto) {
        // 1. 查询用户
        SysUser user = sysUserMapper.selectByUsername(dto.getUsername());
        if (user == null) {
            throw new BusinessException("用户名或密码错误");
        }

        // 2. 验证密码
        if (!passwordEncoder.matches(dto.getPassword(), user.getPassword())) {
            throw new BusinessException("用户名或密码错误");
        }

        // 3. 检查用户状态
        if (user.getStatus() != 1) {
            throw new BusinessException("账号已被禁用");
        }

        log.info("用户登录成功: username={}, id={}", user.getUsername(), user.getId());

        // 4. 生成 JWT Token（小程序用户使用 mp: 前缀区分）
        String token = jwtTokenProvider.generateToken("mp:" + user.getId());

        // 5. 构建返回结果
        Map<String, Object> result = new HashMap<>();
        result.put("token", token);
        result.put("userInfo", convertToVO(user));

        return result;
    }

    @Override
    public MpUserVO getUserInfo(Long userId) {
        SysUser user = sysUserMapper.selectById(userId);
        if (user == null) {
            throw new BusinessException("用户不存在");
        }
        return convertToVO(user);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void updateUserInfo(Long userId, String nickname, String avatar) {
        SysUser user = sysUserMapper.selectById(userId);
        if (user == null) {
            throw new BusinessException("用户不存在");
        }

        if (nickname != null && !nickname.trim().isEmpty()) {
            user.setNickname(nickname.trim());
        }
        if (avatar != null) {
            user.setAvatar(avatar);
        }

        user.setUpdateTime(LocalDateTime.now());
        sysUserMapper.updateById(user);
    }

    /**
     * 转换为 VO
     */
    private MpUserVO convertToVO(SysUser user) {
        MpUserVO vo = new MpUserVO();
        vo.setId(user.getId());
        vo.setUniqueId("LV-" + String.format("%08X", user.getId())); // 基于ID生成唯一标识
        vo.setUsername(user.getUsername());
        vo.setNickname(user.getNickname());
        vo.setAvatar(user.getAvatar());
        vo.setEmail(user.getEmail());
        vo.setGender(0); // sys_user 没有 gender 字段，默认未知
        return vo;
    }
}
