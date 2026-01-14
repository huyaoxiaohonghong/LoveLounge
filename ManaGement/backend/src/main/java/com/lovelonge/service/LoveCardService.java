package com.lovelonge.service;

import com.baomidou.mybatisplus.extension.service.IService;
import com.lovelonge.common.PageResult;
import com.lovelonge.entity.LoveCard;

/**
 * 恋爱卡片服务
 */
public interface LoveCardService extends IService<LoveCard> {

    /**
     * 分页查询（按用户ID过滤）
     */
    PageResult<LoveCard> getPage(Integer current, Integer size, String content, Integer status, Long userId);

    /**
     * 获取详情（增加浏览量）
     */
    LoveCard getDetailById(Long id);

    /**
     * 创建卡片
     */
    void createCard(LoveCard card);

    /**
     * 更新卡片
     */
    void updateCard(LoveCard card);

    /**
     * 删除卡片
     */
    void deleteCard(Long id);

    /**
     * 点赞
     */
    void likeCard(Long id);

    /**
     * 获取3D展示数据（前100条热门）
     */
    java.util.List<LoveCard> getGalaxyData();
}
