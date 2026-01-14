package com.lovelonge.service;

import com.lovelonge.common.PageResult;
import com.lovelonge.entity.CocktailBase;
import com.lovelonge.entity.CocktailCreation;
import com.lovelonge.entity.CocktailIngredient;

import java.util.List;

/**
 * 酒馆服务
 */
public interface CocktailService {

    /**
     * 获取所有基酒
     */
    List<CocktailBase> getAllBases();

    /**
     * 获取所有配料
     */
    List<CocktailIngredient> getAllIngredients();

    /**
     * 分页查询创作（按用户ID过滤）
     */
    PageResult<CocktailCreation> getCreationPage(Integer current, Integer size, String name, Long baseId, Long userId);

    /**
     * 获取创作详情
     */
    CocktailCreation getCreationById(Long id);

    /**
     * 创建鸡尾酒
     */
    CocktailCreation createCocktail(CocktailCreation creation);

    /**
     * 更新鸡尾酒
     */
    void updateCocktail(CocktailCreation creation);

    /**
     * 删除鸡尾酒
     */
    void deleteCocktail(Long id);

    /**
     * 点赞
     */
    void likeCocktail(Long id);

    /**
     * 获取3D展示数据
     */
    List<CocktailCreation> getGalaxyData();
}
