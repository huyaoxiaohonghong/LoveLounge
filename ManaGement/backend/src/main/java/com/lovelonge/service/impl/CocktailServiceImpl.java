package com.lovelonge.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.lovelonge.common.PageResult;
import com.lovelonge.entity.CocktailBase;
import com.lovelonge.entity.CocktailCreation;
import com.lovelonge.entity.CocktailIngredient;
import com.lovelonge.mapper.CocktailBaseMapper;
import com.lovelonge.mapper.CocktailCreationMapper;
import com.lovelonge.mapper.CocktailIngredientMapper;
import com.lovelonge.service.CocktailService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * 酒馆服务实现
 */
@Service
@RequiredArgsConstructor
public class CocktailServiceImpl implements CocktailService {

    private final CocktailBaseMapper baseMapper;
    private final CocktailIngredientMapper ingredientMapper;
    private final CocktailCreationMapper creationMapper;

    @Override
    public List<CocktailBase> getAllBases() {
        LambdaQueryWrapper<CocktailBase> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(CocktailBase::getStatus, 1)
                .orderByAsc(CocktailBase::getSort);
        return baseMapper.selectList(wrapper);
    }

    @Override
    public List<CocktailIngredient> getAllIngredients() {
        LambdaQueryWrapper<CocktailIngredient> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(CocktailIngredient::getStatus, 1)
                .orderByAsc(CocktailIngredient::getSort);
        return ingredientMapper.selectList(wrapper);
    }

    @Override
    public PageResult<CocktailCreation> getCreationPage(Integer current, Integer size, String name, Long baseId,
            Long userId) {
        LambdaQueryWrapper<CocktailCreation> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(userId != null, CocktailCreation::getUserId, userId)
                .like(StringUtils.hasText(name), CocktailCreation::getName, name)
                .eq(baseId != null, CocktailCreation::getBaseId, baseId)
                .eq(CocktailCreation::getStatus, 1)
                .orderByDesc(CocktailCreation::getCreateTime);

        Page<CocktailCreation> page = creationMapper.selectPage(new Page<>(current, size), wrapper);

        // 填充基酒名称
        if (!page.getRecords().isEmpty()) {
            Map<Long, String> baseNameMap = getAllBases().stream()
                    .collect(Collectors.toMap(CocktailBase::getId, CocktailBase::getName));
            page.getRecords().forEach(c -> c.setBaseName(baseNameMap.get(c.getBaseId())));
        }

        return new PageResult<>(page.getCurrent(), page.getSize(), page.getTotal(), page.getRecords());
    }

    @Override
    public CocktailCreation getCreationById(Long id) {
        CocktailCreation creation = creationMapper.selectById(id);
        if (creation != null) {
            // 增加浏览量
            creation.setViewCount(creation.getViewCount() + 1);
            creationMapper.updateById(creation);

            // 填充基酒名称
            CocktailBase base = baseMapper.selectById(creation.getBaseId());
            if (base != null) {
                creation.setBaseName(base.getName());
            }

            // 填充配料名称
            if (creation.getIngredients() != null) {
                Map<Long, String> ingredientNameMap = getAllIngredients().stream()
                        .collect(Collectors.toMap(CocktailIngredient::getId, CocktailIngredient::getName));
                creation.getIngredients().forEach(item -> item.setName(ingredientNameMap.get(item.getId())));
            }
        }
        return creation;
    }

    @Override
    public CocktailCreation createCocktail(CocktailCreation creation) {
        creation.setLikeCount(0);
        creation.setViewCount(0);
        creation.setStatus(1);
        creationMapper.insert(creation);
        return creation;
    }

    @Override
    public void updateCocktail(CocktailCreation creation) {
        creationMapper.updateById(creation);
    }

    @Override
    public void deleteCocktail(Long id) {
        creationMapper.deleteById(id);
    }

    @Override
    public void likeCocktail(Long id) {
        CocktailCreation creation = creationMapper.selectById(id);
        if (creation != null) {
            creation.setLikeCount(creation.getLikeCount() + 1);
            creationMapper.updateById(creation);
        }
    }

    @Override
    public List<CocktailCreation> getGalaxyData() {
        LambdaQueryWrapper<CocktailCreation> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(CocktailCreation::getStatus, 1)
                .orderByDesc(CocktailCreation::getLikeCount)
                .last("LIMIT 100");

        List<CocktailCreation> list = creationMapper.selectList(wrapper);

        // 填充基酒名称
        if (!list.isEmpty()) {
            Map<Long, String> baseNameMap = getAllBases().stream()
                    .collect(Collectors.toMap(CocktailBase::getId, CocktailBase::getName));
            list.forEach(c -> c.setBaseName(baseNameMap.get(c.getBaseId())));
        }

        return list;
    }
}
