package com.lovelonge.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.lovelonge.common.PageResult;
import com.lovelonge.entity.LoveCard;
import com.lovelonge.mapper.LoveCardMapper;
import com.lovelonge.service.LoveCardService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.List;

/**
 * 恋爱卡片服务实现
 */
@Service
@RequiredArgsConstructor
public class LoveCardServiceImpl extends ServiceImpl<LoveCardMapper, LoveCard> implements LoveCardService {

    @Override
    public PageResult<LoveCard> getPage(Integer current, Integer size, String content, Integer status, Long userId) {
        LambdaQueryWrapper<LoveCard> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(userId != null, LoveCard::getUserId, userId)
                .like(StringUtils.hasText(content), LoveCard::getContent, content)
                .eq(status != null, LoveCard::getStatus, status)
                .orderByDesc(LoveCard::getCreateTime);

        Page<LoveCard> page = page(new Page<>(current, size), wrapper);
        return new PageResult<>(page.getCurrent(), page.getSize(), page.getTotal(), page.getRecords());
    }

    @Override
    public LoveCard getDetailById(Long id) {
        LoveCard card = getById(id);
        if (card != null) {
            // 增加浏览量
            card.setViewCount(card.getViewCount() + 1);
            updateById(card);
        }
        return card;
    }

    @Override
    public void createCard(LoveCard card) {
        card.setLikeCount(0);
        card.setViewCount(0);
        card.setStatus(1);
        save(card);
    }

    @Override
    public void updateCard(LoveCard card) {
        updateById(card);
    }

    @Override
    public void deleteCard(Long id) {
        removeById(id);
    }

    @Override
    public void likeCard(Long id) {
        LoveCard card = getById(id);
        if (card != null) {
            card.setLikeCount(card.getLikeCount() + 1);
            updateById(card);
        }
    }

    @Override
    public List<LoveCard> getGalaxyData() {
        LambdaQueryWrapper<LoveCard> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(LoveCard::getStatus, 1)
                .orderByDesc(LoveCard::getLikeCount)
                .last("LIMIT 100");
        return list(wrapper);
    }
}
