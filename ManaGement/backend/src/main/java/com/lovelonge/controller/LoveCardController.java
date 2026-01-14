package com.lovelonge.controller;

import com.lovelonge.common.PageResult;
import com.lovelonge.common.Result;
import com.lovelonge.entity.LoveCard;
import com.lovelonge.security.LoginUser;
import com.lovelonge.service.LoveCardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 恋爱卡片控制器
 */
@Tag(name = "恋爱卡片管理")
@RestController
@RequestMapping("/api/love-cards")
@RequiredArgsConstructor
public class LoveCardController {

    private final LoveCardService loveCardService;

    @Operation(summary = "卡片列表（只显示自己的）")
    @GetMapping
    @PreAuthorize("@ss.hasPermission('love:card:list')")
    public Result<PageResult<LoveCard>> list(
            @AuthenticationPrincipal LoginUser loginUser,
            @RequestParam(defaultValue = "1") Integer current,
            @RequestParam(defaultValue = "10") Integer size,
            @RequestParam(required = false) String content,
            @RequestParam(required = false) Integer status) {
        // 只查询当前用户自己的卡片
        Long userId = loginUser.getUserId();
        return Result.success(loveCardService.getPage(current, size, content, status, userId));
    }

    @Operation(summary = "卡片详情")
    @GetMapping("/{id}")
    @PreAuthorize("@ss.hasPermission('love:card:query')")
    public Result<LoveCard> getById(@PathVariable Long id) {
        return Result.success(loveCardService.getDetailById(id));
    }

    @Operation(summary = "创建卡片")
    @PostMapping
    @PreAuthorize("@ss.hasPermission('love:card:add')")
    public Result<Void> create(@AuthenticationPrincipal LoginUser loginUser, @RequestBody LoveCard card) {
        // 设置当前用户ID
        card.setUserId(loginUser.getUserId());
        loveCardService.createCard(card);
        return Result.success();
    }

    @Operation(summary = "更新卡片")
    @PutMapping("/{id}")
    @PreAuthorize("@ss.hasPermission('love:card:edit')")
    public Result<Void> update(@PathVariable Long id, @RequestBody LoveCard card) {
        card.setId(id);
        loveCardService.updateCard(card);
        return Result.success();
    }

    @Operation(summary = "删除卡片")
    @DeleteMapping("/{id}")
    @PreAuthorize("@ss.hasPermission('love:card:delete')")
    public Result<Void> delete(@PathVariable Long id) {
        loveCardService.deleteCard(id);
        return Result.success();
    }

    @Operation(summary = "点赞卡片")
    @PostMapping("/{id}/like")
    public Result<Void> like(@PathVariable Long id) {
        loveCardService.likeCard(id);
        return Result.success();
    }

    @Operation(summary = "3D星球数据")
    @GetMapping("/galaxy")
    public Result<List<LoveCard>> getGalaxyData() {
        return Result.success(loveCardService.getGalaxyData());
    }
}
