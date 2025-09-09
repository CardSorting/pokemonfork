import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@auth';
import { ImageGenerationQueries } from '@db/queries/image-generation';

// PATCH /api/image-generation/images/[imageId] - Update image (favorite, visibility, etc.)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ imageId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const resolvedParams = await params;
    const imageId = parseInt(resolvedParams.imageId);
    const { isFavorite, isVisible } = await request.json();

    // Verify image belongs to user
    const image = await ImageGenerationQueries.getImageById(imageId);
    if (!image || image.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Image not found or access denied' },
        { status: 404 }
      );
    }

    if (typeof isFavorite === 'boolean') {
      await ImageGenerationQueries.toggleImageFavorite(imageId, isFavorite);
    }

    if (typeof isVisible === 'boolean') {
      await ImageGenerationQueries.toggleImageVisibility(imageId, isVisible);
    }

    return NextResponse.json({
      success: true,
      message: 'Image updated successfully',
    });
  } catch (error) {
    console.error('Error updating image:', error);
    return NextResponse.json(
      { error: 'Failed to update image' },
      { status: 500 }
    );
  }
}

// DELETE /api/image-generation/images/[imageId] - Delete image
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ imageId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const resolvedParams = await params;
    const imageId = parseInt(resolvedParams.imageId);

    // Verify image belongs to user
    const image = await ImageGenerationQueries.getImageById(imageId);
    if (!image || image.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Image not found or access denied' },
        { status: 404 }
      );
    }

    await ImageGenerationQueries.deleteImage(imageId);

    return NextResponse.json({
      success: true,
      message: 'Image deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting image:', error);
    return NextResponse.json(
      { error: 'Failed to delete image' },
      { status: 500 }
    );
  }
}