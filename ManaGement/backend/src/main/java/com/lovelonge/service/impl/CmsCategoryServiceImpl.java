package com.lovelonge.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.lovelonge.entity.CmsCategory;
import com.lovelonge.exception.BusinessException;
import com.lovelonge.mapper.CmsCategoryMapper;
import com.lovelonge.service.CmsCategoryService;
import com.lovelonge.vo.CmsCategoryVO;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.BeanUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * 文章分类服务实现
 */
@Service
@RequiredArgsConstructor
public class CmsCategoryServiceImpl implements CmsCategoryService {

    private final CmsCategoryMapper categoryMapper;

    @Override
    public List<CmsCategoryVO> getCategoryTree() {
        List<CmsCategory> allCategories = categoryMapper.selectList(
                new LambdaQueryWrapper<CmsCategory>()
                        .orderByAsc(CmsCategory::getSort));

        // 转换为 VO
        List<CmsCategoryVO> voList = allCategories.stream()
                .map(this::toVO)
                .collect(Collectors.toList());

        // 构建树形结构
        Map<Long, List<CmsCategoryVO>> childrenMap = voList.stream()
                .filter(vo -> vo.getParentId() != null && vo.getParentId() > 0)
                .collect(Collectors.groupingBy(CmsCategoryVO::getParentId));

        voList.forEach(vo -> vo.setChildren(childrenMap.getOrDefault(vo.getId(), new ArrayList<>())));

        // 返回顶级分类
        return voList.stream()
                .filter(vo -> vo.getParentId() == null || vo.getParentId() == 0)
                .collect(Collectors.toList());
    }

    @Override
    public List<CmsCategory> getAllCategories() {
        return categoryMapper.selectList(
                new LambdaQueryWrapper<CmsCategory>()
                        .eq(CmsCategory::getStatus, 1)
                        .orderByAsc(CmsCategory::getSort));
    }

    @Override
    public CmsCategory getById(Long id) {
        return categoryMapper.selectById(id);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void create(CmsCategory category) {
        // 检查同名分类
        Long count = categoryMapper.selectCount(
                new LambdaQueryWrapper<CmsCategory>()
                        .eq(CmsCategory::getName, category.getName())
                        .eq(CmsCategory::getParentId, category.getParentId() != null ? category.getParentId() : 0));
        if (count > 0) {
            throw new BusinessException("分类名称已存在");
        }

        if (category.getParentId() == null) {
            category.setParentId(0L);
        }
        if (category.getSort() == null) {
            category.setSort(0);
        }
        if (category.getStatus() == null) {
            category.setStatus(1);
        }

        categoryMapper.insert(category);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void update(CmsCategory category) {
        CmsCategory existing = categoryMapper.selectById(category.getId());
        if (existing == null) {
            throw new BusinessException("分类不存在");
        }

        categoryMapper.updateById(category);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void delete(Long id) {
        // 检查是否有子分类
        Long childCount = categoryMapper.selectCount(
                new LambdaQueryWrapper<CmsCategory>()
                        .eq(CmsCategory::getParentId, id));
        if (childCount > 0) {
            throw new BusinessException("存在子分类，无法删除");
        }

        categoryMapper.deleteById(id);
    }

    private CmsCategoryVO toVO(CmsCategory category) {
        CmsCategoryVO vo = new CmsCategoryVO();
        BeanUtils.copyProperties(category, vo);
        return vo;
    }
}
