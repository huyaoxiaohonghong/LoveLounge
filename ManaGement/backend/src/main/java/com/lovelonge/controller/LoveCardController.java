package com.lovelonge.controller;

import com.lovelonge.common.PageResult;
import com.lovelonge.common.Result;
import com.lovelonge.entity.LoveCard;
import com.lovelonge.security.LoginUser;
import com.lovelonge.service.LoveCardService;
import com.lovelonge.service.SpringAIService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * 恋爱卡片控制器
 */
@Slf4j
@Tag(name = "恋爱卡片管理")
@RestController
@RequestMapping("/api/love-cards")
@RequiredArgsConstructor
public class LoveCardController {

    private final LoveCardService loveCardService;
    private final SpringAIService springAIService;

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

    @Operation(summary = "AI 优化留言风格")
    @PostMapping("/optimize-message")
    @PreAuthorize("@ss.hasPermission('love:card:add')")
    public Result<Map<String, String>> optimizeMessage(@RequestBody Map<String, String> request) {
        String message = request.get("message");
        String style = request.get("style");

        log.info("📝 收到留言优化请求: style={}, message={}", style, message);

        if (message == null || message.trim().isEmpty()) {
            return Result.error(400, "留言内容不能为空");
        }

        try {
            String optimizedMessage = optimizeLoveMessage(message, style);
            log.info("✅ 留言优化成功: {}", optimizedMessage);
            return Result.success(Map.of("optimizedMessage", optimizedMessage, "originalMessage", message));
        } catch (Exception e) {
            log.error("❌ 留言优化失败: {}", e.getMessage(), e);
            return Result.error(500, "AI 优化失败: " + e.getMessage());
        }
    }

    /**
     * 根据风格优化恋爱留言
     */
    private String optimizeLoveMessage(String message, String style) {
        String styleName = switch (style) {
            case "ancient" -> "古风 (使用古典诗词风格，引用古诗词典故，如月下相思、执手相望等意象)";
            case "romantic" -> "浪漫 (使用唯美浪漫的现代语言，营造甜蜜温馨的氛围)";
            case "sweet" -> "甜蜜 (使用可爱撒娇的口吻，带有俏皮活泼的语气)";
            case "literary" -> "文艺 (使用富有哲理的文艺语言，引用名著或诗歌意象)";
            case "humorous" -> "幽默 (使用诙谐幽默的方式表达爱意，让人会心一笑)";
            case "poetic" -> "诗意 (将留言改写成一首短诗或词，押韵优美)";
            default -> "浪漫 (使用唯美浪漫的现代语言)";
        };

        log.info("🎨 优化风格: {}", styleName);

        String systemPrompt = String.format("""
                你是一位专业的恋爱留言优化师。请将用户的恋爱留言按照「%s」风格进行优化改写。

                要求：
                1. 保留原意，提升表达的美感和情感深度
                2. 使用符合风格的词汇和句式
                3. 控制在50-150字之间
                4. 直接输出优化后的内容，不要加任何解释
                """, styleName);

        return springAIService.chat(systemPrompt, "请优化这段恋爱留言：" + message);
    }
}
