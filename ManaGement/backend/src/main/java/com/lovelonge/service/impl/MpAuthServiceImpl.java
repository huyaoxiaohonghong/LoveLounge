package com.lovelonge.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.lovelonge.dto.MpLoginDTO;
import com.lovelonge.entity.MpUser;
import com.lovelonge.exception.BusinessException;
import com.lovelonge.mapper.MpUserMapper;
import com.lovelonge.security.JwtTokenProvider;
import com.lovelonge.service.MpAuthService;
import com.lovelonge.vo.MpUserVO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.BeanUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

/**
 * 小程序认证服务实现
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class MpAuthServiceImpl implements MpAuthService {

    private final MpUserMapper mpUserMapper;
    private final JwtTokenProvider jwtTokenProvider;
    private final ObjectMapper objectMapper;

    @Value("${wechat.miniprogram.appId:}")
    private String appId;

    @Value("${wechat.miniprogram.appSecret:}")
    private String appSecret;

    /**
     * 微信 code2Session 接口地址
     */
    private static final String CODE2SESSION_URL = "https://api.weixin.qq.com/sns/jscode2session?appid=%s&secret=%s&js_code=%s&grant_type=authorization_code";

    @Override
    public Map<String, Object> login(MpLoginDTO dto) {
        // 1. 调用微信接口获取 openId
        String openId;
        String unionId = null;

        if (appId.isEmpty() || appSecret.isEmpty()) {
            // 开发模式：使用 mock openId
            log.warn("微信小程序 appId/appSecret 未配置，使用开发模式");
            openId = "dev_" + dto.getCode();
        } else {
            // 正式模式：调用微信接口
            try {
                RestTemplate restTemplate = new RestTemplate();
                String url = String.format(CODE2SESSION_URL, appId, appSecret, dto.getCode());
                String response = restTemplate.getForObject(url, String.class);

                JsonNode jsonNode = objectMapper.readTree(response);

                if (jsonNode.has("errcode") && jsonNode.get("errcode").asInt() != 0) {
                    String errMsg = jsonNode.has("errmsg") ? jsonNode.get("errmsg").asText() : "未知错误";
                    log.error("微信登录失败: {}", errMsg);
                    throw new BusinessException("微信登录失败: " + errMsg);
                }

                openId = jsonNode.get("openid").asText();
                if (jsonNode.has("unionid")) {
                    unionId = jsonNode.get("unionid").asText();
                }
            } catch (BusinessException e) {
                throw e;
            } catch (Exception e) {
                log.error("调用微信接口异常", e);
                throw new BusinessException("微信登录失败，请稍后重试");
            }
        }

        // 2. 查询或创建用户
        MpUser user = mpUserMapper.selectByOpenId(openId);
        if (user == null) {
            user = new MpUser();
            user.setOpenId(openId);
            user.setUnionId(unionId);
            user.setNickname("微信用户");
            user.setStatus(1);
            user.setCreateTime(LocalDateTime.now());
            user.setUpdateTime(LocalDateTime.now());
            mpUserMapper.insert(user);
            log.info("新用户注册成功: openId={}", openId);
        } else {
            // 更新 unionId
            if (unionId != null && !unionId.equals(user.getUnionId())) {
                user.setUnionId(unionId);
                user.setUpdateTime(LocalDateTime.now());
                mpUserMapper.updateById(user);
            }
        }

        // 3. 生成 JWT Token（使用 mp: 前缀区分小程序用户）
        String token = jwtTokenProvider.generateToken("mp:" + user.getId());

        // 4. 构建返回结果
        Map<String, Object> result = new HashMap<>();
        result.put("token", token);

        MpUserVO userVO = new MpUserVO();
        BeanUtils.copyProperties(user, userVO);
        result.put("userInfo", userVO);

        return result;
    }

    @Override
    public MpUserVO getUserInfo(Long userId) {
        MpUser user = mpUserMapper.selectById(userId);
        if (user == null) {
            throw new BusinessException("用户不存在");
        }

        MpUserVO vo = new MpUserVO();
        BeanUtils.copyProperties(user, vo);
        return vo;
    }

    @Override
    public void updateUserInfo(Long userId, String nickname, String avatar) {
        MpUser user = mpUserMapper.selectById(userId);
        if (user == null) {
            throw new BusinessException("用户不存在");
        }

        if (nickname != null) {
            user.setNickname(nickname);
        }
        if (avatar != null) {
            user.setAvatar(avatar);
        }
        user.setUpdateTime(LocalDateTime.now());
        mpUserMapper.updateById(user);
    }
}
