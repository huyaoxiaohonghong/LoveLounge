package com.lovelonge.vo;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * 文件视图对象
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "文件信息")
public class FileVO {

    @Schema(description = "文件ID")
    private Long id;

    @Schema(description = "文件名")
    private String name;

    @Schema(description = "原始文件名")
    private String originalName;

    @Schema(description = "文件路径(Key)")
    private String path;

    @Schema(description = "访问URL")
    private String url;

    @Schema(description = "缩略图URL(200x200)")
    private String thumbnailUrl;

    @Schema(description = "文件大小(字节)")
    private Long size;

    @Schema(description = "格式化的文件大小")
    private String sizeFormatted;

    @Schema(description = "文件类型")
    private String type;

    @Schema(description = "存储类型: local, bitiful")
    private String storageType;

    @Schema(description = "创建时间")
    private LocalDateTime createTime;
}
