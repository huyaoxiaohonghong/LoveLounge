package com.lovelonge.controller;

import com.lovelonge.common.PageResult;
import com.lovelonge.common.Result;
import com.lovelonge.entity.CocktailBase;
import com.lovelonge.entity.CocktailCreation;
import com.lovelonge.entity.CocktailIngredient;
import com.lovelonge.security.LoginUser;
import com.lovelonge.service.CocktailService;
import com.lovelonge.service.GeminiImageService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * 酒馆管理控制器
 */
@Tag(name = "酒馆管理")
@RestController
@RequestMapping("/api/cocktail")
@RequiredArgsConstructor
public class CocktailController {

    private final CocktailService cocktailService;
    private final GeminiImageService geminiImageService;

    @Operation(summary = "获取所有基酒")
    @GetMapping("/bases")
    public Result<List<CocktailBase>> getAllBases() {
        return Result.success(cocktailService.getAllBases());
    }

    @Operation(summary = "获取所有配料")
    @GetMapping("/ingredients")
    public Result<List<CocktailIngredient>> getAllIngredients() {
        return Result.success(cocktailService.getAllIngredients());
    }

    @Operation(summary = "创作列表（只显示自己的）")
    @GetMapping("/creations")
    @PreAuthorize("@ss.hasPermission('cocktail:creation:list')")
    public Result<PageResult<CocktailCreation>> listCreations(
            @AuthenticationPrincipal LoginUser loginUser,
            @RequestParam(defaultValue = "1") Integer current,
            @RequestParam(defaultValue = "10") Integer size,
            @RequestParam(required = false) String name,
            @RequestParam(required = false) Long baseId) {
        // 只查询当前用户自己的创作
        Long userId = loginUser.getUserId();
        return Result.success(cocktailService.getCreationPage(current, size, name, baseId, userId));
    }

    @Operation(summary = "创作详情")
    @GetMapping("/creations/{id}")
    @PreAuthorize("@ss.hasPermission('cocktail:creation:query')")
    public Result<CocktailCreation> getCreationById(@PathVariable Long id) {
        return Result.success(cocktailService.getCreationById(id));
    }

    @Operation(summary = "创建鸡尾酒")
    @PostMapping("/creations")
    @PreAuthorize("@ss.hasPermission('cocktail:creation:add')")
    public Result<CocktailCreation> createCocktail(
            @AuthenticationPrincipal LoginUser loginUser,
            @RequestBody CocktailCreation creation) {
        // 设置当前用户ID
        creation.setUserId(loginUser.getUserId());
        return Result.success(cocktailService.createCocktail(creation));
    }

    @Operation(summary = "更新鸡尾酒")
    @PutMapping("/creations/{id}")
    @PreAuthorize("@ss.hasPermission('cocktail:creation:edit')")
    public Result<Void> updateCocktail(@PathVariable Long id, @RequestBody CocktailCreation creation) {
        creation.setId(id);
        cocktailService.updateCocktail(creation);
        return Result.success();
    }

    @Operation(summary = "删除鸡尾酒")
    @DeleteMapping("/creations/{id}")
    @PreAuthorize("@ss.hasPermission('cocktail:creation:delete')")
    public Result<Void> deleteCocktail(@PathVariable Long id) {
        cocktailService.deleteCocktail(id);
        return Result.success();
    }

    @Operation(summary = "点赞鸡尾酒")
    @PostMapping("/creations/{id}/like")
    public Result<Void> likeCocktail(@PathVariable Long id) {
        cocktailService.likeCocktail(id);
        return Result.success();
    }

    @Operation(summary = "AI生成鸡尾酒图片")
    @PostMapping("/generate-image")
    @PreAuthorize("@ss.hasPermission('cocktail:creation:add')")
    public Result<Map<String, String>> generateImage(@RequestBody CocktailCreation creation) {
        String imageUrl = geminiImageService.generateCocktailImage(creation);
        return Result.success(Map.of("imageUrl", imageUrl, "prompt", geminiImageService.getLastPrompt()));
    }

    @Operation(summary = "3D星球数据")
    @GetMapping("/galaxy")
    public Result<List<CocktailCreation>> getGalaxyData() {
        return Result.success(cocktailService.getGalaxyData());
    }
}
