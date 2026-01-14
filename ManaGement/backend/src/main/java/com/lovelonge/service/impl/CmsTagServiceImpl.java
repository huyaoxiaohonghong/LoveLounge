package com.lovelonge.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.lovelonge.entity.CmsTag;
import com.lovelonge.exception.BusinessException;
import com.lovelonge.mapper.CmsTagMapper;
import com.lovelonge.service.CmsTagService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * 标签服务实现
 */
@Service
@RequiredArgsConstructor
public class CmsTagServiceImpl implements CmsTagService {

    private final CmsTagMapper tagMapper;

    @Override
    public List<CmsTag> getAllTags() {
        return tagMapper.selectList(
                new LambdaQueryWrapper<CmsTag>()
                        .orderByDesc(CmsTag::getCreateTime));
    }

    @Override
    public CmsTag getById(Long id) {
        return tagMapper.selectById(id);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void create(CmsTag tag) {
        // 检查同名标签
        Long count = tagMapper.selectCount(
                new LambdaQueryWrapper<CmsTag>()
                        .eq(CmsTag::getName, tag.getName()));
        if (count > 0) {
            throw new BusinessException("标签名称已存在");
        }

        if (tag.getColor() == null || tag.getColor().isEmpty()) {
            tag.setColor("blue");
        }

        tagMapper.insert(tag);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void update(CmsTag tag) {
        CmsTag existing = tagMapper.selectById(tag.getId());
        if (existing == null) {
            throw new BusinessException("标签不存在");
        }

        tagMapper.updateById(tag);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void delete(Long id) {
        tagMapper.deleteById(id);
    }
}
