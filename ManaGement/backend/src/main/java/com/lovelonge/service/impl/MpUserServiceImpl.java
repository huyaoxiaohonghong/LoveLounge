package com.lovelonge.service.impl;

import cn.hutool.core.util.StrUtil;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.lovelonge.common.PageResult;
import com.lovelonge.entity.MpUser;
import com.lovelonge.exception.BusinessException;
import com.lovelonge.mapper.MpUserMapper;
import com.lovelonge.service.MpUserService;
import com.lovelonge.vo.MpUserVO;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.BeanUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

/**
 * 小程序用户服务实现
 */
@Service
@RequiredArgsConstructor
public class MpUserServiceImpl implements MpUserService {

    private final MpUserMapper mpUserMapper;

    @Override
    public PageResult<MpUserVO> getPage(Integer current, Integer size, String keyword, Integer status) {
        Page<MpUser> page = new Page<>(current, size);

        LambdaQueryWrapper<MpUser> wrapper = new LambdaQueryWrapper<>();

        // 关键词搜索（昵称或用户名）
        if (StrUtil.isNotBlank(keyword)) {
            wrapper.and(w -> w
                    .like(MpUser::getNickname, keyword)
                    .or()
                    .like(MpUser::getUsername, keyword));
        }

        // 状态筛选
        wrapper.eq(status != null, MpUser::getStatus, status);

        // 按创建时间倒序
        wrapper.orderByDesc(MpUser::getCreateTime);

        Page<MpUser> result = mpUserMapper.selectPage(page, wrapper);

        // 转换为 VO
        List<MpUserVO> voList = result.getRecords().stream()
                .map(this::convertToVO)
                .collect(Collectors.toList());

        return PageResult.of(result.getCurrent(), result.getSize(), result.getTotal(), voList);
    }

    @Override
    public MpUserVO getDetailById(Long id) {
        MpUser user = mpUserMapper.selectById(id);
        if (user == null) {
            throw new BusinessException("用户不存在");
        }
        return convertToVO(user);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void updateStatus(Long id, Integer status) {
        MpUser user = mpUserMapper.selectById(id);
        if (user == null) {
            throw new BusinessException("用户不存在");
        }

        if (status != 0 && status != 1) {
            throw new BusinessException("状态值不合法");
        }

        user.setStatus(status);
        user.setUpdateTime(LocalDateTime.now());
        mpUserMapper.updateById(user);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void deleteUser(Long id) {
        MpUser user = mpUserMapper.selectById(id);
        if (user == null) {
            throw new BusinessException("用户不存在");
        }
        mpUserMapper.deleteById(id);
    }

    /**
     * 转换为 VO
     */
    private MpUserVO convertToVO(MpUser user) {
        MpUserVO vo = new MpUserVO();
        BeanUtils.copyProperties(user, vo);
        return vo;
    }
}
